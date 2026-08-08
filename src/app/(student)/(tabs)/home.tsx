import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { CURRENT_STUDENT_ID } from "@/constants/students";
import {
  ProgramDay,
  RoutineTemplate,
  StudentProgram,
} from "@/interfaces/workout";
import { createWorkoutSession, findIncompleteSession } from "@/utils/workoutSession";
import { getStudentProfile } from "@/utils/studentProfile";
import { getActivityByDate } from "@/utils/progressAggregation";
import { colors } from "@/theme/tokens";
import {
  ActivityHeatmap,
  Button,
  Card,
  EmptyState,
  PressableScale,
  Screen,
  ScreenScrollView,
  SkeletonCard,
} from "@/components/ui";

/** "Buenos días/tardes/noches" en vez de un "Hoy" fijo — mismos cortes que
 * usa el resto del mundo hispanohablante (mañana hasta 12, tarde hasta 19). */
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

interface NextRoutine {
  programName: string;
  dayPosition: number;
  totalDays: number;
  template: RoutineTemplate;
}

export default function StudentHomeScreen() {
  const router = useRouter();
  const [nextRoutine, setNextRoutine] = useState<NextRoutine | null>(null);
  const [hasProgramWithoutDays, setHasProgramWithoutDays] = useState(false);
  const [studentFirstName, setStudentFirstName] = useState<string | undefined>();
  const [activityData, setActivityData] = useState<Record<string, number>>({});
  // Cubre el único frame real en el que no se sabe todavía si hay rutina o no
  // (antes de que el useFocusEffect de abajo corra) — sin esto se ve un
  // parpadeo del EmptyState antes de la tarjeta real. No hay espera artificial:
  // la lectura de MMKV sigue siendo síncrona.
  const [isLoading, setIsLoading] = useState(true);

  // Recarga al ganar foco: el coach puede haber asignado/cambiado el programa
  // mientras el alumno tenía la app en background, o el alumno pudo haber
  // editado su nombre en la pestaña Perfil.
  useFocusEffect(
    useCallback(() => {
      const profile = getStudentProfile(CURRENT_STUDENT_ID);
      setStudentFirstName(profile?.name.split(" ")[0]);
      setActivityData(getActivityByDate(CURRENT_STUDENT_ID));

      const programs =
        localStore.getObject<StudentProgram[]>("student_programs") || [];
      const activeProgram = programs.find(
        (p) => p.student_id === CURRENT_STUDENT_ID && p.is_active
      );

      if (!activeProgram) {
        setNextRoutine(null);
        setHasProgramWithoutDays(false);
        setIsLoading(false);
        return;
      }

      const allDays =
        localStore.getObject<ProgramDay[]>("program_days") || [];
      const days = allDays
        .filter((d) => d.program_id === activeProgram.id)
        .sort((a, b) => a.day_position - b.day_position);

      if (days.length === 0) {
        setNextRoutine(null);
        setHasProgramWithoutDays(true);
        setIsLoading(false);
        return;
      }
      setHasProgramWithoutDays(false);

      // La cola es circular: si current_position se pasa del total de días
      // (o el programa se guardó con un valor desfasado), se envuelve al día 1.
      const normalizedPosition =
        (((activeProgram.current_position - 1) % days.length) + days.length) %
          days.length +
        1;
      const nextDay =
        days.find((d) => d.day_position === normalizedPosition) || days[0];

      const templates =
        localStore.getObject<RoutineTemplate[]>("routine_templates") || [];
      const template = templates.find((t) => t.id === nextDay.template_id);

      if (!template) {
        setNextRoutine(null);
        setIsLoading(false);
        return;
      }

      setNextRoutine({
        programName: activeProgram.name,
        dayPosition: nextDay.day_position,
        totalDays: days.length,
        template,
      });
      setIsLoading(false);
    }, [])
  );

  const handleStartWorkout = () => {
    if (!nextRoutine) return;

    // Si ya hay un entrenamiento sin terminar, se retoma en vez de crear uno
    // nuevo (evita sesiones duplicadas si el alumno salió a medio camino).
    const incomplete = findIncompleteSession(CURRENT_STUDENT_ID);
    const sessionId =
      incomplete?.id ?? createWorkoutSession(CURRENT_STUDENT_ID, nextRoutine.template);

    router.push(`/(student)/workout/active?sessionId=${sessionId}`);
  };

  return (
    <Screen>
      <ScreenScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16 }}
      >
        {/* Cabecera con saludo y logout */}
        <View className="flex-row justify-between items-center mb-8">
          <View>
            <Text className="text-neutral-400 text-xs font-semibold uppercase tracking-widest">
              {getGreeting()}
            </Text>
            <Text className="text-3xl font-black text-white mt-1">
              ¡Hola{studentFirstName ? `, ${studentFirstName}` : ""}!
            </Text>
          </View>
          <PressableScale
            onPress={() => router.push("/(student)/exercises/library")}
            haptic="light"
            accessibilityRole="button"
            className="w-10 h-10 rounded-full bg-ink-900 border border-ink-800 justify-center items-center"
          >
            <SymbolView name="magnifyingglass" tintColor={colors.icon} size={16} />
          </PressableScale>
        </View>

        {isLoading ? (
          <SkeletonCard />
        ) : nextRoutine ? (
          <Card padding="lg" radius="xl">
            <View className="flex-row justify-between items-center mb-4">
              <Text
                className="text-[10px] font-bold text-brand-500 uppercase tracking-widest flex-1 pr-2"
                numberOfLines={1}
              >
                {nextRoutine.programName}
              </Text>
              <View className="bg-brand-500/10 border border-brand-500/20 px-2.5 py-1 rounded-full">
                <Text className="text-[10px] font-semibold text-brand-500 uppercase">
                  Día {nextRoutine.dayPosition} de {nextRoutine.totalDays}
                </Text>
              </View>
            </View>

            <Text className="text-2xl font-black text-white mb-1">
              {nextRoutine.template.name}
            </Text>
            <Text className="text-neutral-400 text-sm mb-6 font-normal">
              {nextRoutine.template.exercises?.length ?? 0}{" "}
              {(nextRoutine.template.exercises?.length ?? 0) === 1
                ? "ejercicio"
                : "ejercicios"}
            </Text>

            {/* Lista breve de ejercicios de la rutina de hoy */}
            <View className="mb-6">
              {(nextRoutine.template.exercises ?? []).map((ex, idx, arr) => (
                <View
                  key={ex.id || `${idx}-${ex.exercise_id}`}
                  className={`flex-row items-center py-2.5 ${
                    idx !== arr.length - 1 ? "border-b border-ink-800" : ""
                  }`}
                >
                  <View className="w-6 h-6 rounded-full bg-ink-800 justify-center items-center mr-3">
                    <Text className="text-[10px] font-bold text-neutral-400">
                      {idx + 1}
                    </Text>
                  </View>
                  <Text
                    className="text-white text-sm font-semibold flex-1"
                    numberOfLines={1}
                  >
                    {ex.name}
                  </Text>
                  <Text className="text-neutral-500 text-xs font-normal">
                    {ex.sets?.length || ex.target_sets || 0} series
                  </Text>
                </View>
              ))}
            </View>

            <Button
              label="Comenzar Entrenamiento"
              icon="play.fill"
              onPress={handleStartWorkout}
              haptic="medium"
            />
          </Card>
        ) : (
          <EmptyState
            icon="figure.strengthtraining.traditional"
            title={
              hasProgramWithoutDays
                ? "Tu programa aún no tiene rutinas"
                : "Aún no tienes un programa asignado"
            }
            description="Pídele a tu coach que te asigne una rutina para empezar a entrenar."
            className="mt-4"
          />
        )}

        {!isLoading ? (
          <Card padding="lg" radius="xl" className="mt-4">
            <Text className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-4">
              Tu Actividad
            </Text>
            <ActivityHeatmap data={activityData} />
          </Card>
        ) : null}
      </ScreenScrollView>
    </Screen>
  );
}
