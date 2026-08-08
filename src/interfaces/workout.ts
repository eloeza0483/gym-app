// 1. Ejercicio base de la biblioteca (Soporta catálogo del exercises-dataset)
// Cómo se registra cada ejercicio en la serie: determina qué campos de SessionSet aplican.
export type TrackingType =
  | "weight_reps"
  | "duration"
  | "bodyweight_assisted"
  | "distance";

export const TRACKING_TYPE_LABELS: Record<TrackingType, string> = {
  weight_reps: "Peso × Reps",
  duration: "Duración",
  bodyweight_assisted: "Peso Corporal / Asistido",
  distance: "Distancia",
};

export interface Exercise {
  id: string; // UUID o ID del catálogo
  professional_id?: string; // Opcional (null si es global del sistema)
  name: string;
  name_en?: string; // Nombre original del exercises-dataset, mientras se traduce el resto del catálogo
  body_part: string; // Ej: "chest", "back"
  equipment: string; // Ej: "dumbbell", "barbell"
  target: string; // Ej: "biceps", "abs"
  tracking_type?: TrackingType; // Default efectivo: "weight_reps" si no viene definido
  instructions?: string; // Pasos en español
  gif_url?: string; // URL absoluta del GIF (medio propio generado con IA)
  image_url?: string; // URL absoluta de la miniatura
  media_status?: "pending" | "approved" | "rejected"; // Curación humana del catálogo IA
}

// 2. Tipos de Serie soportados en el entrenamiento
export type SetType = "normal" | "warmup" | "drop" | "failure";

export const SET_TYPE_LABELS: Record<SetType, string> = {
  normal: "Normal",
  warmup: "Calentamiento",
  drop: "Drop Set",
  failure: "Al Fallo",
};

// 3. Estructura de Serie Individual dentro de un Ejercicio en la Plantilla
export interface TemplateSet {
  id: string;
  set_number: number;
  type: SetType;
  target_reps: string; // Ej: "8-10", "12", "Fallo" (weight_reps / bodyweight_assisted)
  target_rpe?: number; // Esfuerzo percibido objetivo (ej: 8)
  target_duration_seconds?: number; // Usado cuando el ejercicio es tracking_type "duration"
  target_distance_meters?: number; // Usado cuando el ejercicio es tracking_type "distance"
}

// 4. Ejercicio asignado a una plantilla (con orden, superseries y series individuales)
export interface TemplateExercise {
  id: string;
  template_id?: string;
  exercise_id: string;
  name: string;
  order_position: number; // Orden de ejecución (1, 2, 3...)
  superset_group?: string; // Etiqueta opcional para agrupar (ej: "A", "B")
  rest_seconds?: number; // Descanso planeado; alimenta el rest timer automático
  sets: TemplateSet[]; // Arreglo de series detalladas

  // Campos de compatibilidad hacia atrás
  target_sets?: number;
  target_reps?: string;
  target_rpe?: number;
}

// 5. Plantilla de Rutina creada por el profesional (ej: "Torso Enfoque Fuerza")
export interface RoutineTemplate {
  id: string;
  professional_id: string;
  name: string;
  description?: string;
  exercises?: TemplateExercise[];
}

// 6. Programa asignado al alumno: cola flexible de plantillas ("días").
// El alumno siempre abre "la siguiente" según current_position, sin importar
// el día calendario — así se perdonan faltas sin romper el programa.
export interface StudentProgram {
  id: string;
  student_id: string;
  professional_id: string;
  name: string; // Ej: "Fuerza - Agosto 2026"
  is_active: boolean;
  current_position: number; // Puntero a ProgramDay.day_position
  created_at: string;
}

// 7. Día del programa: qué plantilla toca en cada posición de la cola
export interface ProgramDay {
  id: string;
  program_id: string;
  template_id: string;
  day_position: number; // Orden en la cola (1, 2, 3...), NO día de la semana
}

// 8. Sesión de entrenamiento que realiza el alumno
export interface WorkoutSession {
  id: string;
  student_id: string;
  template_id?: string; // Opcional (por si entrena sin plantilla)
  client_uuid: string; // Generado en el dispositivo al crear la sesión — clave de idempotencia del sync
  name: string; // Ej: "Torso Lunes"
  is_freestyle?: boolean; // true si el alumno entrenó libre (no fue lo asignado por el coach)
  started_at: string; // ISO String
  completed_at?: string; // ISO String (null si sigue entrenando)
  notes?: string;
  is_synced: boolean; // CLAVE para Offline-First
  created_at: string;
  updated_at?: string;
}

// 9. Ejercicios agregados a la sesión de entrenamiento actual
export interface SessionExercise {
  id: string;
  session_id: string;
  exercise_id: string;
  order_position: number;
  superset_group?: string; // Copia denormalizada del agrupamiento planeado en la plantilla
}

// 10. Comentario contextual (Coach ↔ Alumno) sobre una sesión o un ejercicio puntual.
// Reemplaza la necesidad de un chat general: se comenta sobre algo concreto y se
// responde ahí mismo.
export interface Comment {
  id: string;
  author_id: string;
  session_id: string;
  session_exercise_id?: string; // Ausente si el comentario es sobre toda la sesión
  body: string;
  created_at: string;
}

// 11. Series reales que registra el alumno en caliente
export interface SessionSet {
  id: string;
  session_exercise_id: string;
  set_number: number;
  set_type: SetType; // Copiado de TemplateSet al generar la sesión; excluye "warmup" del cálculo de PRs
  planned_reps?: string; // Lo que planificó el coach
  planned_rpe?: number;
  planned_weight?: number; // Objetivo calculado por auto-progresión (§13). Ausente si el
  // alumno no tiene regla para este ejercicio o si nunca lo entrenó antes.
  // Columnas de resultado real. Cuáles aplican depende de Exercise.tracking_type:
  actual_weight?: number; // "weight_reps"
  actual_reps?: number; // "weight_reps" | "bodyweight_assisted"
  actual_duration_seconds?: number; // "duration"
  actual_distance_meters?: number; // "distance"
  assist_weight?: number; // "bodyweight_assisted": negativo = asistido, positivo = lastrado
  actual_rpe?: number; // El RPE que sintió
  is_completed: boolean; // Check de serie realizada
  is_extra?: boolean; // true si el alumno la agregó en caliente (no viene de la plantilla del coach) — solo estas se pueden borrar
  created_at: string;
}

// 12. Récords Personales (PRs) del alumno — LOG de eventos, no un valor único que se
// sobrescribe: cada fila es un PR roto. El PR "actual" es la fila más reciente por
// (student_id, exercise_id, pr_type). Se detecta por 3 criterios, no solo peso máximo.
export type PersonalRecordType = "max_weight" | "est_1rm" | "volume";

export interface PersonalRecord {
  id: string;
  student_id: string;
  exercise_id: string;
  session_set_id?: string; // Serie que originó el PR
  pr_type: PersonalRecordType;
  value: number; // kg, kg estimados (1RM) o kg totales (volumen), según pr_type
  reps_at_value?: number;
  achieved_at: string;
}

// 12b. Forma DERIVADA de PR (Paso 17) — se calcula al leer desde
// workout_sessions/session_exercises/session_sets, no se persiste (no hay
// escritor de "personal_records" todavía; PersonalRecord arriba queda
// modelado pero sin uso real). "best" cubre duration/distance/
// bodyweight_assisted, que solo usan un criterio en vez de los 3 de
// PersonalRecordType.
export type DerivedPersonalRecordType = PersonalRecordType | "best";

export interface DerivedPersonalRecord {
  exerciseId: string;
  exerciseName: string;
  trackingType: TrackingType;
  prType: DerivedPersonalRecordType;
  value: number;
  repsAtValue?: number;
  achievedAt: string;
  sessionId: string;
}

// 13. Auto-Progresión (Paso 20). Regla por (alumno, rutina, ejercicio) que
// define cuánto y cada cuánto debe subir el peso, con un tope que avisa al
// coach cuando se alcanza.
//
// Modelo de dos anclas, decisión de producto (ver HISTORY.md):
//   - El INCREMENTO parte del último peso REAL que levantó el alumno en ese
//     ejercicio, así que se autocorrige si el alumno es irregular.
//   - El TOPE se ancla a `anchor_weight`, capturado UNA vez al crear la regla,
//     así que es un número fijo que el coach ve desde el día 1.
//
// `last_increment_at` es el único campo mutable: todo lo demás (objetivo
// vigente, tope, si está topada) se deriva al leer, igual que los PRs del §12b.
export type ProgressionCadence = "weekly" | "biweekly" | "monthly";

export const PROGRESSION_CADENCE_LABELS: Record<ProgressionCadence, string> = {
  weekly: "Semanal",
  biweekly: "Quincenal",
  monthly: "Mensual",
};

// Compartido por el incremento y por el límite: ambos se expresan en kg
// absolutos o como porcentaje.
export type ProgressionAmountMode = "absolute" | "percent";

export interface ProgressionRule {
  id: string;
  student_id: string;
  template_id: string; // La regla vive en una rutina concreta: el mismo ejercicio
  // puede progresar distinto en dos plantillas del programa.
  exercise_id: string;
  increment_mode: ProgressionAmountMode;
  increment_value: number; // kg, o % sobre el último peso real
  cadence: ProgressionCadence;
  limit_mode: ProgressionAmountMode;
  limit_value: number; // +kg máximos sobre el ancla, o % sobre el ancla
  anchor_weight: number; // PR max_weight al crear la regla (o escrito a mano si no hay historial)
  last_increment_at: string; // ISO. Arranca en created_at; solo avanza al TERMINAR una sesión.
  created_at: string;
}
