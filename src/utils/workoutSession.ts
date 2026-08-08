import { localStore } from "@/database/localStore";
import {
  RoutineTemplate,
  SessionExercise,
  SessionSet,
  SetType,
  StudentProgram,
  WorkoutSession,
} from "@/interfaces/workout";
import { applyProgressionTargets, bumpProgressionAfterSession } from "./progression";

// Busca una sesión sin terminar de este alumno (para retomarla en vez de
// crear una duplicada si salió de la app a medio entrenamiento).
export function findIncompleteSession(
  studentId: string
): WorkoutSession | undefined {
  const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
  return sessions.find((s) => s.student_id === studentId && !s.completed_at);
}

// Crea una sesión de entrenamiento a partir de una plantilla: una
// WorkoutSession + un SessionExercise por cada TemplateExercise + un
// SessionSet por cada TemplateSet. Tolera plantillas "legacy" (creadas
// antes del rediseño de esquema) que no tienen `id` en el ejercicio ni un
// arreglo `sets[]`, solo los campos de compatibilidad `target_sets`/
// `target_reps`/`target_rpe` — en ese caso se sintetizan N series simples.
export function createWorkoutSession(
  studentId: string,
  template: RoutineTemplate
): string {
  const sessionId = `session-${Date.now()}`;
  const now = new Date().toISOString();

  const newSession: WorkoutSession = {
    id: sessionId,
    student_id: studentId,
    template_id: template.id,
    client_uuid: `${sessionId}-${Math.random().toString(36).slice(2, 8)}`,
    name: template.name,
    is_freestyle: false,
    started_at: now,
    is_synced: false,
    created_at: now,
  };

  const newExercises: SessionExercise[] = [];
  const newSets: SessionSet[] = [];

  (template.exercises ?? []).forEach((templateExercise, exIdx) => {
    const exerciseKey = templateExercise.id || `legacy-${exIdx}-${templateExercise.exercise_id}`;
    const sessionExerciseId = `sex-${sessionId}-${exerciseKey}`;

    newExercises.push({
      id: sessionExerciseId,
      session_id: sessionId,
      exercise_id: templateExercise.exercise_id,
      order_position: templateExercise.order_position ?? exIdx + 1,
      superset_group: templateExercise.superset_group,
    });

    // Plantillas nuevas ya traen `sets[]` granular; las legacy solo tienen
    // `target_sets` suelto — se sintetizan series equivalentes.
    const templateSets =
      templateExercise.sets && templateExercise.sets.length > 0
        ? templateExercise.sets
        : Array.from({ length: templateExercise.target_sets ?? 0 }, (_, i) => ({
            id: `${exerciseKey}-legacy-set-${i + 1}`,
            set_number: i + 1,
            type: "normal" as SetType,
            target_reps: templateExercise.target_reps ?? "",
            target_rpe: templateExercise.target_rpe,
          }));

    templateSets.forEach((templateSet) => {
      newSets.push({
        id: `sset-${sessionId}-${exerciseKey}-${templateSet.set_number}`,
        session_exercise_id: sessionExerciseId,
        set_number: templateSet.set_number,
        set_type: templateSet.type,
        planned_reps: templateSet.target_reps,
        planned_rpe: templateSet.target_rpe,
        is_completed: false,
        created_at: now,
      });
    });
  });

  // Auto-progresión (Paso 20): escribe `planned_weight` en las series de
  // trabajo según las reglas del coach para esta rutina. Es un no-op si el
  // alumno no tiene el switch activo, no hay reglas, o nunca entrenó el
  // ejercicio antes (sin historial no hay peso base del cual partir).
  const targetedSets = applyProgressionTargets(
    studentId,
    template.id,
    newSets,
    new Map(newExercises.map((ex) => [ex.id, ex.exercise_id]))
  );

  const existingSessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
  const existingExercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
  const existingSets = localStore.getObject<SessionSet[]>("session_sets") || [];

  localStore.set("workout_sessions", [...existingSessions, newSession]);
  localStore.set("session_exercises", [...existingExercises, ...newExercises]);
  localStore.set("session_sets", [...existingSets, ...targetedSets]);

  return sessionId;
}

// Marca la sesión como terminada y avanza +1 la posición del programa activo
// del alumno (la normalización circular ya vive en home.tsx al leer).
export function finishWorkoutSession(sessionId: string): void {
  const now = new Date().toISOString();

  const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
  const session = sessions.find((s) => s.id === sessionId);
  if (!session) return;

  const updatedSessions = sessions.map((s) =>
    s.id === sessionId ? { ...s, completed_at: now, updated_at: now } : s
  );
  localStore.set("workout_sessions", updatedSessions);

  // Auto-progresión (Paso 20): consumir el escalón de calendario de los
  // ejercicios que sí se entrenaron. Va acá y no en createWorkoutSession a
  // propósito — así descartar un entrenamiento a medias no quema la subida de
  // la semana y discardWorkoutSession no necesita rollback.
  const trainedExerciseIds = (
    localStore.getObject<SessionExercise[]>("session_exercises") || []
  )
    .filter((ex) => ex.session_id === sessionId)
    .map((ex) => ex.exercise_id);

  bumpProgressionAfterSession(
    session.student_id,
    trainedExerciseIds,
    session.started_at,
    now
  );

  const programs = localStore.getObject<StudentProgram[]>("student_programs") || [];
  const activeProgram = programs.find(
    (p) => p.student_id === session.student_id && p.is_active
  );
  if (!activeProgram) return;

  const updatedPrograms = programs.map((p) =>
    p.id === activeProgram.id
      ? { ...p, current_position: p.current_position + 1 }
      : p
  );
  localStore.set("student_programs", updatedPrograms);
}

// Utilidad de lectura para la pantalla de Workout Mode: junta sesión +
// ejercicios + series, ya agrupados por ejercicio en orden de plantilla.
export interface WorkoutExerciseGroup {
  sessionExercise: SessionExercise;
  sets: SessionSet[];
}

export function loadWorkoutData(sessionId: string): {
  session: WorkoutSession | undefined;
  groups: WorkoutExerciseGroup[];
} {
  const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
  const session = sessions.find((s) => s.id === sessionId);

  const allExercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];

  const sessionExercises = allExercises
    .filter((ex) => ex.session_id === sessionId)
    .sort((a, b) => a.order_position - b.order_position);

  const groups: WorkoutExerciseGroup[] = sessionExercises.map((sessionExercise) => ({
    sessionExercise,
    sets: allSets
      .filter((s) => s.session_exercise_id === sessionExercise.id)
      .sort((a, b) => a.set_number - b.set_number),
  }));

  return { session, groups };
}

// Sobrescribe una serie completa en MMKV (usado al editar un input o marcar
// el check de completado).
export function updateSessionSet(updatedSet: SessionSet): void {
  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];
  const next = allSets.map((s) => (s.id === updatedSet.id ? updatedSet : s));
  localStore.set("session_sets", next);
}

// Borra una serie (botón de basura en la tarjeta de Workout Mode). Si el
// ejercicio dueño se queda sin ninguna serie, también se elimina de
// session_exercises para no dejar un ejercicio fantasma vacío.
export function deleteSessionSet(setId: string): void {
  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];
  const target = allSets.find((s) => s.id === setId);
  if (!target) return;

  const remainingSets = allSets.filter((s) => s.id !== setId);
  localStore.set("session_sets", remainingSets);

  const siblingsLeft = remainingSets.some(
    (s) => s.session_exercise_id === target.session_exercise_id
  );
  if (!siblingsLeft) {
    const allExercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
    localStore.set(
      "session_exercises",
      allExercises.filter((ex) => ex.id !== target.session_exercise_id)
    );
  }
}

// Series de la sesión completada más reciente (que no sea la actual — la
// actual todavía no tiene completed_at, así que ya queda excluida sola) que
// haya incluido este ejercicio. Se llama una sola vez por ejercicio al
// cargar la pantalla, no dentro del render de cada fila.
export function getPreviousPerformanceForExercise(
  studentId: string,
  exerciseId: string
): SessionSet[] | undefined {
  const sessions = (localStore.getObject<WorkoutSession[]>("workout_sessions") || [])
    .filter((s) => s.student_id === studentId && s.completed_at)
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));

  const allExercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];

  for (const session of sessions) {
    const match = allExercises.find(
      (ex) => ex.session_id === session.id && ex.exercise_id === exerciseId
    );
    if (match) {
      return allSets
        .filter((s) => s.session_exercise_id === match.id)
        .sort((a, b) => a.set_number - b.set_number);
    }
  }
  return undefined;
}

// Agrega una serie extra a un ejercicio ya en curso (botón "+ Agregar
// Serie"). El número de serie se calcula sobre las series de ESE ejercicio,
// no sobre el arreglo global.
export function addSessionSet(sessionExerciseId: string): SessionSet {
  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];
  const existing = allSets.filter((s) => s.session_exercise_id === sessionExerciseId);
  const nextSetNumber = Math.max(0, ...existing.map((s) => s.set_number)) + 1;

  const newSet: SessionSet = {
    id: `sset-${sessionExerciseId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    session_exercise_id: sessionExerciseId,
    set_number: nextSetNumber,
    set_type: "normal",
    is_completed: false,
    is_extra: true,
    created_at: new Date().toISOString(),
  };

  localStore.set("session_sets", [...allSets, newSet]);
  return newSet;
}

// Agrega un ejercicio no planeado a la sesión en curso (botón "+ Agregar
// Ejercicio"), con una primera serie vacía lista para editar.
export function addExerciseToSession(
  sessionId: string,
  exerciseId: string
): { sessionExercise: SessionExercise; initialSet: SessionSet } {
  const allExercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
  const existingInSession = allExercises.filter((ex) => ex.session_id === sessionId);
  const nextOrderPosition = Math.max(0, ...existingInSession.map((ex) => ex.order_position)) + 1;

  const sessionExercise: SessionExercise = {
    id: `sex-${sessionId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    session_id: sessionId,
    exercise_id: exerciseId,
    order_position: nextOrderPosition,
  };

  localStore.set("session_exercises", [...allExercises, sessionExercise]);

  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];
  const initialSet: SessionSet = {
    id: `sset-${sessionExercise.id}-1`,
    session_exercise_id: sessionExercise.id,
    set_number: 1,
    set_type: "normal",
    is_completed: false,
    is_extra: true,
    created_at: new Date().toISOString(),
  };
  localStore.set("session_sets", [...allSets, initialSet]);

  return { sessionExercise, initialSet };
}

// Descarta por completo un entrenamiento en curso: borra la sesión y todos
// sus ejercicios/series de MMKV. A diferencia de finishWorkoutSession, NO
// toca current_position — la rutina sigue pendiente para un intento real.
export function discardWorkoutSession(sessionId: string): void {
  const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
  localStore.set("workout_sessions", sessions.filter((s) => s.id !== sessionId));

  const allExercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
  const exercisesToRemove = new Set(
    allExercises.filter((ex) => ex.session_id === sessionId).map((ex) => ex.id)
  );
  localStore.set(
    "session_exercises",
    allExercises.filter((ex) => ex.session_id !== sessionId)
  );

  const allSets = localStore.getObject<SessionSet[]>("session_sets") || [];
  localStore.set(
    "session_sets",
    allSets.filter((s) => !exercisesToRemove.has(s.session_exercise_id))
  );
}
