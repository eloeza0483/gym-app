// 1. Ejercicio base de la biblioteca (Soporta catálogo del exercises-dataset)
export interface Exercise {
  id: string; // UUID o ID del catálogo
  professional_id?: string; // Opcional (null si es global del sistema)
  name: string;
  body_part: string; // Ej: "chest", "back"
  equipment: string; // Ej: "dumbbell", "barbell"
  target: string; // Ej: "biceps", "abs"
  instructions?: string; // Pasos en español
  gif_url?: string; // URL absoluta del GIF
  image_url?: string; // URL absoluta de la miniatura
}

// 2. Plantilla de Rutina creada por el profesional (ej: "Torso Enfoque Fuerza")
export interface RoutineTemplate {
  id: string;
  professional_id: string;
  name: string;
  description?: string;
}

// 3. Ejercicio asignado a una plantilla con sus objetivos
export interface TemplateExercise {
  id: string;
  template_id: string;
  exercise_id: string;
  order_position: number; // Orden en que se hace (1, 2, 3...)
  target_sets: number; // Cuántas series hacer
  target_reps: string; // Ej: "8-10" o "12"
  target_rpe?: number; // Esfuerzo objetivo (ej: 8)
}

// 4. Sesión de entrenamiento que realiza el alumno
export interface WorkoutSession {
  id: string;
  student_id: string;
  template_id?: string; // Opcional (por si entrena sin plantilla)
  name: string; // Ej: "Torso Lunes"
  started_at: string; // ISO String
  completed_at?: string; // ISO String (null si sigue entrenando)
  notes?: string;
  is_synced: boolean; // CLAVE para Offline-First
  created_at: string;
}

// 5. Ejercicios agregados a la sesión de entrenamiento actual
export interface SessionExercise {
  id: string;
  session_id: string;
  exercise_id: string;
  order_position: number;
}

// 6. Series reales que registra el alumno en caliente
export interface SessionSet {
  id: string;
  session_exercise_id: string;
  set_number: number;
  planned_reps?: string; // Lo que planificó el coach
  planned_rpe?: number;
  actual_weight?: number; // Lo que cargó el alumno en la vida real
  actual_reps?: number; // Las repeticiones que logró hacer
  actual_rpe?: number; // El RPE que sintió
  is_completed: boolean; // Check de serie realizada
  created_at: string;
}

// 7. Récords Personales (PRs) del alumno
export interface PersonalRecord {
  id: string;
  student_id: string;
  exercise_id: string;
  max_weight: number; // Máximo peso levantado
  reps_at_max_weight: number; // Repeticiones logradas con ese peso
  estimated_1rm?: number; // Una repetición máxima estimada
  achieved_at: string;
}
