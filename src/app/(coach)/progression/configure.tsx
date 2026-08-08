import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import {
  PROGRESSION_CADENCE_LABELS,
  ProgramDay,
  ProgressionRule,
  RoutineTemplate,
  StudentProgram,
} from "@/interfaces/workout";
import { colors } from "@/theme/tokens";
import {
  getRuleStatus,
  getRulesForStudent,
  supportsProgression,
  type ProgressionRuleStatus,
} from "@/utils/progression";
import {
  Card,
  Chip,
  EmptyState,
  Pill,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SectionLabel,
} from "@/components/ui";

// Plantillas distintas del programa activo del alumno. La cola puede repetir
// la misma rutina varias veces (Push, Pull, Legs, Push...) pero configurar su
// progresión dos veces no tendría sentido: se deduplica por template_id.
function loadStudentTemplates(studentId: string): RoutineTemplate[] {
  const programs = localStore.getObject<StudentProgram[]>("student_programs") || [];
  const activeProgram = programs.find((p) => p.student_id === studentId && p.is_active);
  if (!activeProgram) return [];

  const days = localStore.getObject<ProgramDay[]>("program_days") || [];
  const templates = localStore.getObject<RoutineTemplate[]>("routine_templates") || [];

  const seen = new Set<string>();
  const result: RoutineTemplate[] = [];

  for (const day of days.filter((d) => d.program_id === activeProgram.id)) {
    if (seen.has(day.template_id)) continue;
    seen.add(day.template_id);
    const template = templates.find((t) => t.id === day.template_id);
    if (template) result.push(template);
  }

  return result;
}

// Resumen de una regla en una línea: "+2.5 kg semanal · tope 75 kg".
function describeRule(rule: ProgressionRule): string {
  const amount =
    rule.increment_mode === "absolute" ? `+${rule.increment_value} kg` : `+${rule.increment_value}%`;
  return `${amount} ${PROGRESSION_CADENCE_LABELS[rule.cadence].toLowerCase()}`;
}

export default function ConfigureProgressionScreen() {
  const router = useRouter();
  const { studentId, studentName } = useLocalSearchParams<{
    studentId: string;
    studentName: string;
  }>();

  const [templates, setTemplates] = useState<RoutineTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [statusByExerciseId, setStatusByExerciseId] = useState<
    Record<string, ProgressionRuleStatus>
  >({});

  // Recarga al ganar foco: el coach vuelve acá al cerrar el editor, tanto con
  // "Guardar" como arrastrando el sheet hacia abajo.
  useFocusEffect(
    useCallback(() => {
      const studentTemplates = loadStudentTemplates(studentId);
      setTemplates(studentTemplates);

      // Preselecciona la primera rutina para que la pantalla nunca se vea vacía
      // teniendo contenido que mostrar.
      setSelectedTemplateId((prev) => prev ?? studentTemplates[0]?.id ?? null);

      const rules = getRulesForStudent(studentId);
      setStatusByExerciseId(
        Object.fromEntries(rules.map((rule) => [`${rule.template_id}:${rule.exercise_id}`, getRuleStatus(rule)]))
      );
    }, [studentId])
  );

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  const handleOpenEditor = (exerciseId: string, exerciseName: string) => {
    router.push({
      pathname: "/(coach)/progression/rule-editor",
      params: { studentId, templateId: selectedTemplateId!, exerciseId, exerciseName },
    });
  };

  return (
    <Screen>
      <ScreenHeader
        variant="stacked"
        title="Auto-Progresión"
        left={{ label: "Atrás", onPress: () => router.back() }}
      />

      <ScreenScrollView
        withinTabs={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16 }}
      >
        <Text className="text-neutral-400 text-xs font-normal mb-5">
          Elige qué ejercicios de {studentName} deben subir de peso solos, cuánto y cada cuánto.
        </Text>

        {templates.length === 0 ? (
          <EmptyState
            icon="calendar.badge.exclamationmark"
            title="Sin programa asignado"
            description="Asígnale un programa al alumno para poder configurar la progresión de sus rutinas."
          />
        ) : (
          <>
            <SectionLabel tone="brand">Rutina</SectionLabel>
            <View className="flex-row flex-wrap gap-2 mt-3 mb-6">
              {templates.map((template) => (
                <Chip
                  key={template.id}
                  label={template.name}
                  selected={template.id === selectedTemplateId}
                  onPress={() => setSelectedTemplateId(template.id)}
                />
              ))}
            </View>

            <SectionLabel tone="brand">Ejercicios</SectionLabel>
            {(selectedTemplate?.exercises ?? []).length === 0 ? (
              <EmptyState
                variant="dashed"
                icon="dumbbell"
                title="Rutina sin ejercicios"
                description="Esta plantilla no tiene ejercicios que progresar."
                className="mt-3"
              />
            ) : (
              <View className="mt-3">
                {(selectedTemplate?.exercises ?? []).map((exercise) => {
                  const status = statusByExerciseId[`${selectedTemplateId}:${exercise.exercise_id}`];
                  const canProgress = supportsProgression(exercise.exercise_id);

                  return (
                    <Card
                      key={exercise.id || exercise.exercise_id}
                      padding="md"
                      className="mb-3"
                      onPress={
                        canProgress
                          ? () => handleOpenEditor(exercise.exercise_id, exercise.name)
                          : undefined
                      }
                    >
                      <View className="flex-row items-center">
                        <View className="flex-1 pr-3">
                          <Text className="text-white font-bold text-sm" numberOfLines={1}>
                            {exercise.name}
                          </Text>

                          {!canProgress ? (
                            // Subir "2.5 kg" no significa nada en un ejercicio
                            // de duración o distancia.
                            <Text className="text-neutral-600 text-[11px] mt-1 font-normal">
                              No aplica (no es peso × reps)
                            </Text>
                          ) : status ? (
                            <Text className="text-brand-400 text-[11px] mt-1 font-semibold">
                              {describeRule(status.rule)} · tope {status.cap} kg
                            </Text>
                          ) : (
                            <Text className="text-neutral-500 text-[11px] mt-1 font-normal">
                              Sin progresión
                            </Text>
                          )}
                        </View>

                        {status?.isCapped ? <Pill variant="warning" label="En el tope" /> : null}

                        {canProgress ? (
                          <SymbolView
                            name="chevron.right"
                            tintColor={colors.iconMuted}
                            size={14}
                            style={{ marginLeft: 8 }}
                          />
                        ) : null}
                      </View>

                      {status && status.currentTarget !== null ? (
                        <View className="border-t border-ink-800/60 mt-3 pt-3 flex-row items-center justify-between">
                          <Text className="text-neutral-500 text-[11px] font-normal">
                            Última vez: {status.previousWeight} kg
                          </Text>
                          <Text className="text-white text-[11px] font-bold">
                            Próxima: {status.currentTarget} kg
                          </Text>
                        </View>
                      ) : null}
                    </Card>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScreenScrollView>
    </Screen>
  );
}
