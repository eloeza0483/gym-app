import React, { useState, useCallback } from "react";
import { View, Text, Switch } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as Clipboard from "expo-clipboard";
import { localStore } from "@/database/localStore";
import { STUDENTS_ROSTER, DEFAULT_STUDENT_RELATIONS } from "@/constants/students";
import { getProfessionalProfile } from "@/utils/professionalProfile";
import { getRuleStatus, getRulesForStudent } from "@/utils/progression";
import { StudentProgram, ProgramDay } from "@/interfaces/workout";
import { StudentRelation, ProfessionalProfile } from "@/interfaces/user";
import { colors, ink, white } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import {
  Button,
  Card,
  Pill,
  PressableScale,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SkeletonCard,
  SwipeableRow,
  type PillVariant,
  type SwipeableRowTone,
  type SymbolName,
} from "@/components/ui";

// Resumen del programa activo de un alumno, para pintarlo en su tarjeta.
interface ActiveProgramSummary {
  name: string;
  total_days: number;
  current_position: number;
}

// Resumen de auto-progresión de un alumno (Paso 20), para la fila que aparece
// bajo el switch cuando está encendido.
interface ProgressionSummary {
  ruleCount: number;
  cappedCount: number;
}

// Completa con un seed cualquier alumno del roster que todavía no tenga
// relación guardada (primera vez que se abre la pantalla, o el roster creció).
function ensureRelationsSeeded(existing: StudentRelation[]): StudentRelation[] {
  const missing = STUDENTS_ROSTER.filter(
    (s) => !existing.some((r) => r.student_id === s.id)
  );
  if (missing.length === 0) return existing;

  const filled = missing.map((s) => {
    const seed = DEFAULT_STUDENT_RELATIONS.find((r) => r.student_id === s.id);
    return (
      seed ?? {
        id: `relation-${s.id}`,
        student_id: s.id,
        professional_id: "coach-1",
        status: "active" as const,
        payment_method: "cash" as const,
        auto_progression: false,
        created_at: s.created_at,
      }
    );
  });

  return [...existing, ...filled];
}

// Los tres estados de acceso mapean 1:1 a las variantes canónicas de `Pill`.
function getStatusPill(relation: StudentRelation): { variant: PillVariant; label: string } {
  if (relation.status === "paused") {
    return { variant: "danger", label: "Pausado (Vencido)" };
  }
  if (relation.payment_method === "digital") {
    return { variant: "brand", label: "Activo (Digital)" };
  }
  return { variant: "warning", label: "Activo (Efectivo)" };
}

// Ídem para la acción de pausar/reactivar, revelada por swipe (Paso 16) en vez
// de un botón fijo en la tarjeta — mapea 1:1 a los tonos de `SwipeableRow`.
function getStatusAction(
  relation: StudentRelation
): { label: string; icon: SymbolName; tone: SwipeableRowTone } {
  if (relation.status === "paused") {
    return { label: "Reactivar", icon: "play.fill", tone: "brand" };
  }
  if (relation.payment_method === "digital") {
    return { label: "Forzar Pausa", icon: "pause.fill", tone: "danger" };
  }
  return { label: "Pausar", icon: "pause.fill", tone: "neutral" };
}

export default function CoachStudentsScreen() {
  const accent = useAccentTheme();
  const router = useRouter();
  const [programsByStudent, setProgramsByStudent] = useState<
    Record<string, ActiveProgramSummary>
  >({});
  const [relationsByStudent, setRelationsByStudent] = useState<
    Record<string, StudentRelation>
  >({});
  const [progressionByStudent, setProgressionByStudent] = useState<
    Record<string, ProgressionSummary>
  >({});
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Recarga al ganar foco: el coach vuelve aquí después de asignar un programa.
  useFocusEffect(
    useCallback(() => {
      const programs =
        localStore.getObject<StudentProgram[]>("student_programs") || [];
      const days = localStore.getObject<ProgramDay[]>("program_days") || [];

      const summaries: Record<string, ActiveProgramSummary> = {};
      programs
        .filter((p) => p.is_active)
        .forEach((p) => {
          summaries[p.student_id] = {
            name: p.name,
            total_days: days.filter((d) => d.program_id === p.id).length,
            current_position: p.current_position,
          };
        });

      setProgramsByStudent(summaries);

      const storedRelations =
        localStore.getObject<StudentRelation[]>("student_relations") || [];
      const relations = ensureRelationsSeeded(storedRelations);
      if (relations.length !== storedRelations.length) {
        localStore.set("student_relations", relations);
      }
      setRelationsByStudent(
        Object.fromEntries(relations.map((r) => [r.student_id, r]))
      );

      // Auto-progresión: conteo de reglas y cuántas ya tocaron su tope.
      setProgressionByStudent(
        Object.fromEntries(
          STUDENTS_ROSTER.map((student) => {
            const rules = getRulesForStudent(student.id);
            return [
              student.id,
              {
                ruleCount: rules.length,
                cappedCount: rules.filter((rule) => getRuleStatus(rule).isCapped).length,
              },
            ];
          })
        )
      );

      setProfile(getProfessionalProfile());
      setIsLoading(false);
    }, [])
  );

  const persistRelations = (updated: StudentRelation[]) => {
    localStore.set("student_relations", updated);
    setRelationsByStudent(
      Object.fromEntries(updated.map((r) => [r.student_id, r]))
    );
  };

  const handleToggleStatus = (studentId: string) => {
    const all = localStore.getObject<StudentRelation[]>("student_relations") || [];
    const updated = all.map((r) =>
      r.student_id === studentId
        ? { ...r, status: r.status === "active" ? ("paused" as const) : ("active" as const) }
        : r
    );
    persistRelations(updated);
  };

  const handleToggleAutoProgression = (studentId: string, value: boolean) => {
    const all = localStore.getObject<StudentRelation[]>("student_relations") || [];
    const updated = all.map((r) =>
      r.student_id === studentId ? { ...r, auto_progression: value } : r
    );
    persistRelations(updated);
  };

  const handleCopyInviteCode = async () => {
    if (!profile) return;
    await Clipboard.setStringAsync(profile.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleConfigureProgression = (studentId: string, studentName: string) => {
    router.push({
      pathname: "/(coach)/progression/configure",
      params: { studentId, studentName },
    });
  };

  const handleAssign = (studentId: string, studentName: string) => {
    router.push({
      pathname: "/(coach)/programs/assign",
      params: { studentId, studentName },
    });
  };

  return (
    <Screen className="px-6 pt-4">
      <ScreenHeader
        title="Mis Alumnos"
        subtitle={`${STUDENTS_ROSTER.length} alumnos vinculados`}
      />

      {profile && (
        <View className="flex-row items-center justify-between bg-brand-500/10 border border-brand-500/20 rounded-2xl px-4 py-3 mb-5">
          <View className="flex-1 pr-3">
            <Text className="text-neutral-400 text-[10px] uppercase font-semibold tracking-wider">
              Código de invitación
            </Text>
            <Text className="text-white text-lg font-black mt-0.5">
              {profile.invite_code}
            </Text>
          </View>
          <Button
            label={copied ? "¡Copiado!" : "Copiar"}
            icon="doc.on.doc.fill"
            onPress={handleCopyInviteCode}
            size="sm"
            fullWidth={false}
          />
        </View>
      )}

      <ScreenScrollView>
        {isLoading ? (
          <SkeletonCard count={3} />
        ) : (
        STUDENTS_ROSTER.map((student) => {
          const program = programsByStudent[student.id];
          const relation = relationsByStudent[student.id];
          const action = relation ? getStatusAction(relation) : null;

          const card = (
            <Card padding="md" className="mb-4">
              <View className="flex-row items-center">
                <View className="w-11 h-11 rounded-full bg-brand-500/10 border border-brand-500/20 justify-center items-center mr-3">
                  <SymbolView name="person.fill" tintColor={accent.brand} size={18} />
                </View>
                <View className="flex-1 pr-2">
                  <Text className="text-base font-bold text-white">{student.name}</Text>
                  <Text className="text-neutral-500 text-[11px] mt-0.5 font-normal" numberOfLines={1}>
                    {student.email}
                  </Text>
                </View>
              </View>

              {/* Estado de acceso y progresión automática. El control de
                  pausa/reactivación se movió a swipe (Paso 16) — ver el
                  `SwipeableRow` que envuelve esta tarjeta. */}
              {relation && (
                <View className="border-t border-ink-800/60 mt-4 pt-3">
                  {(() => {
                    const pill = getStatusPill(relation);
                    const progression = progressionByStudent[student.id];
                    return (
                      <>
                        <View className="flex-row items-center justify-between">
                          <Pill variant={pill.variant} label={pill.label} />
                          <View className="flex-row items-center">
                            <Text className="text-neutral-500 text-[11px] mr-2 font-normal">
                              Auto-Progresión
                            </Text>
                            <Switch
                              value={relation.auto_progression}
                              onValueChange={(val) =>
                                handleToggleAutoProgression(student.id, val)
                              }
                              trackColor={{ false: ink[700], true: accent.brand }}
                              thumbColor={white}
                              ios_backgroundColor={ink[700]}
                              style={{ transform: [{ scale: 0.8 }] }}
                            />
                          </View>
                        </View>

                        {/* El switch es el master on/off; las reglas por
                            ejercicio se configuran en su propia pantalla.
                            Apagado, la fila desaparece: no hay nada que
                            configurar si la progresión no va a correr. */}
                        {relation.auto_progression && (
                          <PressableScale
                            onPress={() => handleConfigureProgression(student.id, student.name)}
                            haptic="light"
                            accessibilityRole="button"
                            className="flex-row items-center justify-between mt-3 bg-ink-800/40 rounded-xl px-3 py-2.5"
                          >
                            <Text className="text-neutral-300 text-xs font-semibold">
                              {progression?.ruleCount
                                ? `${progression.ruleCount} ${
                                    progression.ruleCount === 1 ? "ejercicio" : "ejercicios"
                                  } con progresión`
                                : "Configurar progresión"}
                            </Text>
                            <View className="flex-row items-center">
                              {progression?.cappedCount ? (
                                <Pill
                                  variant="warning"
                                  label={`${progression.cappedCount} en el tope`}
                                />
                              ) : null}
                              <SymbolView
                                name="chevron.right"
                                tintColor={colors.iconMuted}
                                size={12}
                                style={{ marginLeft: 8 }}
                              />
                            </View>
                          </PressableScale>
                        )}
                      </>
                    );
                  })()}
                </View>
              )}

              {/* Estado del programa asignado */}
              <View className="border-t border-ink-800/60 mt-4 pt-3">
                {program ? (
                  <>
                    <View className="flex-row items-center justify-between">
                      <Text className="text-white font-bold text-xs flex-1 pr-2" numberOfLines={1}>
                        {program.name}
                      </Text>
                      <Pill
                        variant="brand"
                        label={`Día ${program.current_position} de ${program.total_days}`}
                      />
                    </View>
                    <Button
                      label="Cambiar Programa"
                      icon="arrow.triangle.2.circlepath"
                      variant="secondary"
                      size="sm"
                      onPress={() => handleAssign(student.id, student.name)}
                      className="mt-3"
                    />
                  </>
                ) : (
                  <>
                    <Text className="text-neutral-500 text-xs font-normal">
                      Sin programa asignado
                    </Text>
                    <Button
                      label="Asignar Programa"
                      icon="plus"
                      size="sm"
                      onPress={() => handleAssign(student.id, student.name)}
                      className="mt-3"
                    />
                  </>
                )}
              </View>
            </Card>
          );

          if (!action) return <View key={student.id}>{card}</View>;

          return (
            <SwipeableRow
              key={student.id}
              actionLabel={action.label}
              actionIcon={action.icon}
              tone={action.tone}
              onAction={() => handleToggleStatus(student.id)}
            >
              {card}
            </SwipeableRow>
          );
        })
        )}
      </ScreenScrollView>
    </Screen>
  );
}
