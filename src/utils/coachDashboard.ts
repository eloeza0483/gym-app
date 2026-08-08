import { localStore } from "@/database/localStore";
import { STUDENTS_ROSTER } from "@/constants/students";
import { StudentRelation } from "@/interfaces/user";
import { WorkoutSession } from "@/interfaces/workout";
import { CappedProgression, getCappedProgressions } from "./progression";

// Umbral para "lleva días sin entrenar". Un alumno que nunca entrenó también
// cuenta como que necesita atención (daysSinceLastSession === null).
const INACTIVITY_THRESHOLD_DAYS = 7;
// Ventana de "entrenó esta semana": últimos 7 días rolling, no semana ISO —
// evita el corte artificial de lunes y coincide con el mismo umbral de arriba.
const WEEK_WINDOW_DAYS = 7;

export interface StudentActivity {
  studentId: string;
  name: string;
  status: "active" | "paused";
  lastSessionAt: string | null;
  daysSinceLastSession: number | null;
  trainedThisWeek: boolean;
}

export interface CoachDashboardStats {
  activeStudentsCount: number;
  trainedThisWeekCount: number;
  needsAttention: StudentActivity[];
  // Progresiones automáticas que llegaron al tope que fijó el coach: el peso
  // ya no puede subir solo y hace falta que él decida el siguiente paso.
  cappedProgressions: CappedProgression[];
}

function daysBetween(fromISO: string, to: Date): number {
  const ms = to.getTime() - new Date(fromISO).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

export function getStudentActivities(now: Date = new Date()): StudentActivity[] {
  const relations = localStore.getObject<StudentRelation[]>("student_relations") || [];
  const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];

  return STUDENTS_ROSTER.map((student) => {
    const relation = relations.find((r) => r.student_id === student.id);
    const lastSessionAt = sessions
      .filter((s) => s.student_id === student.id && s.completed_at)
      .map((s) => s.completed_at as string)
      .sort()
      .pop();

    const daysSinceLastSession =
      lastSessionAt !== undefined ? daysBetween(lastSessionAt, now) : null;

    return {
      studentId: student.id,
      name: student.name,
      status: relation?.status === "paused" ? "paused" : "active",
      lastSessionAt: lastSessionAt ?? null,
      daysSinceLastSession,
      trainedThisWeek: daysSinceLastSession !== null && daysSinceLastSession < WEEK_WINDOW_DAYS,
    };
  });
}

export function getCoachDashboardStats(now: Date = new Date()): CoachDashboardStats {
  const activities = getStudentActivities(now);
  const active = activities.filter((a) => a.status === "active");

  const needsAttention = active
    .filter(
      (a) => a.daysSinceLastSession === null || a.daysSinceLastSession >= INACTIVITY_THRESHOLD_DAYS
    )
    .sort((a, b) => (b.daysSinceLastSession ?? Infinity) - (a.daysSinceLastSession ?? Infinity));

  return {
    activeStudentsCount: active.length,
    trainedThisWeekCount: active.filter((a) => a.trainedThisWeek).length,
    needsAttention,
    cappedProgressions: getCappedProgressions(now),
  };
}
