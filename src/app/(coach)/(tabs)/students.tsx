import React, { useState, useCallback } from "react";
import { View, Text, TouchableOpacity, ScrollView, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as Clipboard from "expo-clipboard";
import { localStore } from "@/database/localStore";
import {
  STUDENTS_ROSTER,
  DEFAULT_STUDENT_RELATIONS,
  DEFAULT_PROFESSIONAL_PROFILE,
} from "@/constants/students";
import { StudentProgram, ProgramDay } from "@/interfaces/workout";
import { StudentRelation, ProfessionalProfile } from "@/interfaces/user";
import { colors, ink, white } from "@/theme/tokens";

// Resumen del programa activo de un alumno, para pintarlo en su tarjeta.
interface ActiveProgramSummary {
  name: string;
  total_days: number;
  current_position: number;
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

function getStatusPillClasses(relation: StudentRelation) {
  if (relation.status === "paused") {
    return {
      container: "bg-red-500/10 border border-red-500/20",
      text: "text-red-500",
      label: "Pausado (Vencido)",
    };
  }
  if (relation.payment_method === "digital") {
    return {
      container: "bg-brand-500/10 border border-brand-500/20",
      text: "text-brand-500",
      label: "Activo (Digital)",
    };
  }
  return {
    container: "bg-amber-500/10 border border-amber-500/20",
    text: "text-amber-500",
    label: "Activo (Efectivo)",
  };
}

function getStatusActionConfig(relation: StudentRelation) {
  if (relation.status === "paused") {
    return {
      label: "Reactivar",
      icon: "play.fill" as const,
      iconColor: colors.onBrand,
      buttonClass:
        "bg-brand-500 py-2.5 rounded-xl flex-row justify-center items-center",
      textClass: "text-ink-950 font-black text-xs ml-2 uppercase tracking-wider",
    };
  }
  if (relation.payment_method === "digital") {
    return {
      label: "Forzar Pausa",
      icon: "pause.fill" as const,
      iconColor: colors.danger,
      buttonClass:
        "bg-red-500/10 py-2.5 rounded-xl flex-row justify-center items-center border border-red-500/30",
      textClass: "text-red-500 font-black text-xs ml-2 uppercase tracking-wider",
    };
  }
  return {
    label: "Pausar",
    icon: "pause.fill" as const,
    iconColor: colors.icon,
    buttonClass:
      "bg-ink-800/80 py-2.5 rounded-xl flex-row justify-center items-center border border-ink-700/50",
    textClass: "text-neutral-300 font-black text-xs ml-2 uppercase tracking-wider",
  };
}

export default function CoachStudentsScreen() {
  const router = useRouter();
  const [programsByStudent, setProgramsByStudent] = useState<
    Record<string, ActiveProgramSummary>
  >({});
  const [relationsByStudent, setRelationsByStudent] = useState<
    Record<string, StudentRelation>
  >({});
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);
  const [copied, setCopied] = useState(false);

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

      let storedProfile = localStore.getObject<ProfessionalProfile>(
        "professional_profile"
      );
      if (!storedProfile) {
        storedProfile = DEFAULT_PROFESSIONAL_PROFILE;
        localStore.set("professional_profile", storedProfile);
      }
      setProfile(storedProfile);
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

  const handleAssign = (studentId: string, studentName: string) => {
    router.push({
      pathname: "/(coach)/programs/assign",
      params: { studentId, studentName },
    });
  };

  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1 px-6 pt-4" edges={["top", "left", "right"]}>
        <View className="mb-6">
          <Text className="text-3xl font-black text-white">Mis Alumnos</Text>
          <Text className="text-neutral-400 text-xs mt-1 font-normal">
            {STUDENTS_ROSTER.length} alumnos vinculados
          </Text>
        </View>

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
            <TouchableOpacity
              onPress={handleCopyInviteCode}
              activeOpacity={0.7}
              className="bg-brand-500 px-3 py-2 rounded-xl flex-row items-center"
            >
              <SymbolView name="doc.on.doc.fill" tintColor={colors.onBrand} size={13} />
              <Text className="text-ink-950 font-black text-xs ml-1.5">
                {copied ? "¡Copiado!" : "Copiar"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {STUDENTS_ROSTER.map((student) => {
            const program = programsByStudent[student.id];
            const relation = relationsByStudent[student.id];

            return (
              <View
                key={student.id}
                className="bg-ink-900 border border-ink-800 rounded-2xl p-5 mb-4"
              >
                <View className="flex-row items-center">
                  <View className="w-11 h-11 rounded-full bg-brand-500/10 border border-brand-500/20 justify-center items-center mr-3">
                    <SymbolView name="person.fill" tintColor={colors.brand} size={18} />
                  </View>
                  <View className="flex-1 pr-2">
                    <Text className="text-base font-bold text-white">{student.name}</Text>
                    <Text className="text-neutral-500 text-[11px] mt-0.5 font-normal" numberOfLines={1}>
                      {student.email}
                    </Text>
                  </View>
                </View>

                {/* Estado de acceso, progresión automática y control de pausa */}
                {relation && (
                  <View className="border-t border-ink-800/60 mt-4 pt-3">
                    {(() => {
                      const pill = getStatusPillClasses(relation);
                      const action = getStatusActionConfig(relation);
                      return (
                        <>
                          <View className="flex-row items-center justify-between mb-3">
                            <View className={`${pill.container} px-2.5 py-1 rounded-full`}>
                              <Text className={`text-[10px] font-semibold uppercase ${pill.text}`}>
                                {pill.label}
                              </Text>
                            </View>
                            <View className="flex-row items-center">
                              <Text className="text-neutral-500 text-[11px] mr-2 font-normal">
                                Auto-Progresión
                              </Text>
                              <Switch
                                value={relation.auto_progression}
                                onValueChange={(val) =>
                                  handleToggleAutoProgression(student.id, val)
                                }
                                trackColor={{ false: ink[700], true: colors.brand }}
                                thumbColor={white}
                                ios_backgroundColor={ink[700]}
                                style={{ transform: [{ scale: 0.8 }] }}
                              />
                            </View>
                          </View>
                          <TouchableOpacity
                            onPress={() => handleToggleStatus(student.id)}
                            activeOpacity={0.8}
                            className={action.buttonClass}
                          >
                            <SymbolView name={action.icon} tintColor={action.iconColor} size={13} />
                            <Text className={action.textClass}>{action.label}</Text>
                          </TouchableOpacity>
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
                        <View className="bg-brand-500/10 border border-brand-500/20 px-2.5 py-1 rounded-full">
                          <Text className="text-[10px] font-semibold text-brand-500 uppercase">
                            Día {program.current_position} de {program.total_days}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleAssign(student.id, student.name)}
                        activeOpacity={0.7}
                        className="mt-3 bg-ink-800/80 py-2 rounded-xl flex-row justify-center items-center border border-ink-700/50"
                      >
                        <SymbolView name="arrow.triangle.2.circlepath" tintColor={colors.icon} size={13} />
                        <Text className="text-neutral-300 font-bold text-xs ml-2">
                          Cambiar Programa
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <Text className="text-neutral-500 text-xs font-normal">
                        Sin programa asignado
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleAssign(student.id, student.name)}
                        activeOpacity={0.8}
                        className="mt-3 bg-brand-500 py-2.5 rounded-xl flex-row justify-center items-center"
                      >
                        <SymbolView name="plus" tintColor={colors.onBrand} size={13} />
                        <Text className="text-ink-950 font-black text-xs ml-2 uppercase tracking-wider">
                          Asignar Programa
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
