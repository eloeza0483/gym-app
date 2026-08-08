import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import {
  DerivedPersonalRecord,
  DerivedPersonalRecordType,
  SessionExercise,
  SessionSet,
  TrackingType,
  WorkoutSession,
} from "@/interfaces/workout";

export interface SessionHistoryEntry {
  sessionId: string;
  name: string;
  completedAt: string;
  isFreestyle: boolean;
  exerciseCount: number;
  totalSets: number;
  totalVolumeKg: number;
}

export interface LoadEvolutionPoint {
  sessionId: string;
  date: string;
  value: number;
}

export function estimate1RM(weight: number, reps: number): number {
  return weight * (1 + reps / 30);
}

function resolveExercise(exerciseId: string): { name: string; trackingType: TrackingType } {
  const catalogExercise = EXERCISES_CATALOG.find((e) => e.id === exerciseId);
  return {
    name: catalogExercise?.name ?? exerciseId,
    trackingType: catalogExercise?.tracking_type ?? "weight_reps",
  };
}

interface SessionAggregate {
  session: WorkoutSession;
  // Series calificantes (sin warmup, is_completed), agrupadas por exercise_id —
  // varios SessionExercise del mismo ejercicio en una misma sesión (ej. una
  // superserie revisitada) se combinan en una sola entrada acá.
  setsByExerciseId: Map<string, SessionSet[]>;
}

function loadCompletedSessionAggregates(studentId: string): SessionAggregate[] {
  const sessions = (localStore.getObject<WorkoutSession[]>("workout_sessions") || [])
    .filter((s) => s.student_id === studentId && s.completed_at)
    .sort((a, b) => (a.completed_at ?? "").localeCompare(b.completed_at ?? ""));

  const allExercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];

  return sessions.map((session) => {
    const sessionExercises = allExercises.filter((ex) => ex.session_id === session.id);
    const setsByExerciseId = new Map<string, SessionSet[]>();

    for (const sessionExercise of sessionExercises) {
      const qualifyingSets = allSets.filter(
        (s) =>
          s.session_exercise_id === sessionExercise.id &&
          s.set_type !== "warmup" &&
          s.is_completed
      );
      if (qualifyingSets.length === 0) continue;

      const existing = setsByExerciseId.get(sessionExercise.exercise_id) ?? [];
      setsByExerciseId.set(sessionExercise.exercise_id, [...existing, ...qualifyingSets]);
    }

    return { session, setsByExerciseId };
  });
}

export interface ExerciseSessionEntry {
  sessionId: string;
  achievedAt: string;
  sets: SessionSet[];
}

// Sesiones (ascendente) en que el alumno hizo este ejercicio, con sus series
// calificantes ya combinadas — base compartida de progresión de PRs, evolución
// y del motor de auto-progresión (Paso 20), que toma la última entrada como
// "lo que levantó la vez pasada".
export function getExerciseSessionEntries(
  studentId: string,
  exerciseId: string
): ExerciseSessionEntry[] {
  const aggregates = loadCompletedSessionAggregates(studentId);
  const entries: ExerciseSessionEntry[] = [];

  for (const { session, setsByExerciseId } of aggregates) {
    const sets = setsByExerciseId.get(exerciseId);
    if (sets && sets.length > 0) {
      entries.push({
        sessionId: session.id,
        achievedAt: session.completed_at ?? "",
        sets,
      });
    }
  }

  return entries;
}

// Valor de una serie relevante para un `prType` "best" (duration/distance/
// bodyweight_assisted) según el tracking_type del ejercicio.
function bestSetValue(set: SessionSet, trackingType: TrackingType): number {
  if (trackingType === "duration") return set.actual_duration_seconds ?? -Infinity;
  if (trackingType === "distance") return set.actual_distance_meters ?? -Infinity;
  return set.actual_reps ?? -Infinity; // bodyweight_assisted: ignora assist_weight
}

// Progresión de un (exerciseId, prType): recorre las sesiones en orden y emite
// una entrada nueva cada vez que se rompe el récord vigente.
function computePrProgression(
  entries: ExerciseSessionEntry[],
  exerciseId: string,
  exerciseName: string,
  trackingType: TrackingType,
  prType: DerivedPersonalRecordType
): DerivedPersonalRecord[] {
  const appliesToTracking =
    prType === "best" ? trackingType !== "weight_reps" : trackingType === "weight_reps";
  if (!appliesToTracking) return [];

  const progression: DerivedPersonalRecord[] = [];
  let best = -Infinity;

  for (const entry of entries) {
    let sessionValue = -Infinity;
    let sessionReps: number | undefined;

    if (prType === "volume") {
      sessionValue = entry.sets.reduce(
        (sum, s) => sum + (s.actual_weight ?? 0) * (s.actual_reps ?? 0),
        0
      );
    } else if (prType === "max_weight") {
      for (const s of entry.sets) {
        const weight = s.actual_weight ?? -Infinity;
        if (weight > sessionValue) {
          sessionValue = weight;
          sessionReps = s.actual_reps;
        }
      }
    } else if (prType === "est_1rm") {
      for (const s of entry.sets) {
        if (s.actual_weight == null || s.actual_reps == null) continue;
        const est = estimate1RM(s.actual_weight, s.actual_reps);
        if (est > sessionValue) {
          sessionValue = est;
          sessionReps = s.actual_reps;
        }
      }
    } else {
      for (const s of entry.sets) {
        const value = bestSetValue(s, trackingType);
        if (value > sessionValue) sessionValue = value;
      }
    }

    if (sessionValue > best && sessionValue > -Infinity) {
      best = sessionValue;
      progression.push({
        exerciseId,
        exerciseName,
        trackingType,
        prType,
        value: sessionValue,
        repsAtValue: sessionReps,
        achievedAt: entry.achievedAt,
        sessionId: entry.sessionId,
      });
    }
  }

  return progression;
}

export function getSessionHistory(studentId: string): SessionHistoryEntry[] {
  const aggregates = loadCompletedSessionAggregates(studentId);

  return aggregates
    .map(({ session, setsByExerciseId }) => {
      let totalSets = 0;
      let totalVolumeKg = 0;

      for (const [exerciseId, sets] of setsByExerciseId) {
        totalSets += sets.length;
        const { trackingType } = resolveExercise(exerciseId);
        if (trackingType === "weight_reps") {
          for (const s of sets) {
            totalVolumeKg += (s.actual_weight ?? 0) * (s.actual_reps ?? 0);
          }
        }
      }

      return {
        sessionId: session.id,
        name: session.name,
        completedAt: session.completed_at ?? "",
        isFreestyle: session.is_freestyle ?? false,
        exerciseCount: setsByExerciseId.size,
        totalSets,
        totalVolumeKg,
      };
    })
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

/**
 * Cuenta de sesiones completadas por día (`YYYY-MM-DD`), para el calendario
 * de actividad del Home. Filtra sesiones con `totalSets === 0` — el residuo
 * de prueba documentado en PROGRESS.md (sesión completada vacía del
 * 2026-08-08) no debe contar como día entrenado.
 */
export function getActivityByDate(studentId: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entry of getSessionHistory(studentId)) {
    if (entry.totalSets === 0 || !entry.completedAt) continue;
    const date = entry.completedAt.slice(0, 10);
    counts[date] = (counts[date] ?? 0) + 1;
  }
  return counts;
}

export function getPersonalRecords(studentId: string): DerivedPersonalRecord[] {
  const aggregates = loadCompletedSessionAggregates(studentId);
  const exerciseIds = new Set<string>();
  for (const { setsByExerciseId } of aggregates) {
    for (const exerciseId of setsByExerciseId.keys()) exerciseIds.add(exerciseId);
  }

  const records: DerivedPersonalRecord[] = [];
  for (const exerciseId of exerciseIds) {
    const { name, trackingType } = resolveExercise(exerciseId);
    const prTypes: DerivedPersonalRecordType[] =
      trackingType === "weight_reps" ? ["max_weight", "est_1rm", "volume"] : ["best"];
    const entries = getExerciseSessionEntries(studentId, exerciseId);

    for (const prType of prTypes) {
      const progression = computePrProgression(entries, exerciseId, name, trackingType, prType);
      const current = progression[progression.length - 1];
      if (current) records.push(current);
    }
  }

  return records.sort((a, b) => b.achievedAt.localeCompare(a.achievedAt));
}

export function getPersonalRecordHistory(
  studentId: string,
  exerciseId: string,
  prType: DerivedPersonalRecordType
): DerivedPersonalRecord[] {
  const { name, trackingType } = resolveExercise(exerciseId);
  const entries = getExerciseSessionEntries(studentId, exerciseId);
  return computePrProgression(entries, exerciseId, name, trackingType, prType);
}

export function getLoadEvolutionForExercise(
  studentId: string,
  exerciseId: string
): LoadEvolutionPoint[] {
  const { trackingType } = resolveExercise(exerciseId);
  const entries = getExerciseSessionEntries(studentId, exerciseId);

  return entries
    .map((entry) => {
      let value = -Infinity;
      for (const s of entry.sets) {
        const candidate =
          trackingType === "weight_reps" ? s.actual_weight ?? -Infinity : bestSetValue(s, trackingType);
        if (candidate > value) value = candidate;
      }
      return { sessionId: entry.sessionId, date: entry.achievedAt, value };
    })
    .filter((point) => point.value > -Infinity);
}
