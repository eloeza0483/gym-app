import { EXERCISES_CATALOG } from "@/constants/exercises";

// Props que cruzan el puente hacia la Live Activity — todo serializable, todo
// epoch ms (nunca `Date`, ver HISTORY.md → Live Activity (Paso 22)). Sin campo
// `mode`: el widget deriva trabajo/descanso de `restEndsAt !== null`, mismo
// invariante que ya usa `active.tsx` para el modal de descanso.
export interface WorkoutActivityProps {
  startedAt: number;
  restStartedAt: number | null;
  restEndsAt: number | null;
  routineName: string;
  nextLabel: string;
  completedSets: number;
  totalSets: number;
  accentColor: string;
  onAccentColor: string;
}

export interface WorkoutActivityCurrentStep {
  exerciseId: string;
  positionInExercise: number;
  totalInExercise: number;
}

// Serie objetivo del descanso activo — se espera el mismo dato ya resuelto
// que `active.tsx` captura en `restContext` al iniciar el descanso. Este
// módulo NO recalcula esa resolución (recalcularla en vivo es el bug ya
// documentado: el puntero queda una serie adelantado); solo la formatea.
export interface WorkoutActivityRestTarget {
  exerciseId: string;
  setNumber: number;
  originExerciseId: string;
}

export interface BuildWorkoutActivityPropsInput {
  routineName: string;
  startedAt: string; // WorkoutSession.started_at, ISO
  restStartedAt: number | null;
  restEndsAt: number | null;
  // Null cuando no hay serie "actual" (ej. entrenamiento recién cargado sin steps).
  currentStep: WorkoutActivityCurrentStep | null;
  // Null durante el descanso significa "última serie del entrenamiento" —
  // distinto de "no aplica" (que es el caso cuando no se está descansando).
  restTarget: WorkoutActivityRestTarget | null;
  completedSets: number;
  totalSets: number;
  accentColor: string;
  onAccentColor: string;
}

// Mismo fallback que `exerciseNameFor` en active.tsx: un ejercicio que ya no
// está en el catálogo (plantilla legacy, o borrado) no debe tronar el mapper.
function exerciseName(exerciseId: string): string {
  return EXERCISES_CATALOG.find((e) => e.id === exerciseId)?.name ?? "Ejercicio";
}

export function buildNextLabel(params: {
  isResting: boolean;
  currentStep: WorkoutActivityCurrentStep | null;
  restTarget: WorkoutActivityRestTarget | null;
}): string {
  const { isResting, currentStep, restTarget } = params;

  if (isResting) {
    if (!restTarget) return "Última serie del entrenamiento";
    return restTarget.exerciseId === restTarget.originExerciseId
      ? `Siguiente: Serie ${restTarget.setNumber} de ${exerciseName(restTarget.originExerciseId)}`
      : `Sigue: ${exerciseName(restTarget.exerciseId)}`;
  }

  if (!currentStep) return "";
  return `Serie ${currentStep.positionInExercise} de ${currentStep.totalInExercise} · ${exerciseName(currentStep.exerciseId)}`;
}

export function buildWorkoutActivityProps(
  input: BuildWorkoutActivityPropsInput
): WorkoutActivityProps {
  const isResting = input.restEndsAt !== null;
  return {
    startedAt: new Date(input.startedAt).getTime(),
    restStartedAt: input.restStartedAt,
    restEndsAt: input.restEndsAt,
    routineName: input.routineName,
    nextLabel: buildNextLabel({ isResting, currentStep: input.currentStep, restTarget: input.restTarget }),
    completedSets: input.completedSets,
    totalSets: input.totalSets,
    accentColor: input.accentColor,
    onAccentColor: input.onAccentColor,
  };
}

// Los timers de la Live Activity tickean nativos (SwiftUI `Text(timerInterval:)`)
// — JS solo necesita llamar `update()` en transiciones reales (cambio de serie,
// inicio/fin de descanso, cambio de acento), nunca en cada tick de segundo.
// `prev === null` cubre el primer `start()`.
export function shouldUpdateActivity(
  prev: WorkoutActivityProps | null,
  next: WorkoutActivityProps
): boolean {
  if (!prev) return true;
  return (
    prev.startedAt !== next.startedAt ||
    prev.restStartedAt !== next.restStartedAt ||
    prev.restEndsAt !== next.restEndsAt ||
    prev.routineName !== next.routineName ||
    prev.nextLabel !== next.nextLabel ||
    prev.completedSets !== next.completedSets ||
    prev.totalSets !== next.totalSets ||
    prev.accentColor !== next.accentColor ||
    prev.onAccentColor !== next.onAccentColor
  );
}

export function buildActivityDeepLink(sessionId: string): string {
  return `gymapp:///workout/active?sessionId=${sessionId}`;
}
