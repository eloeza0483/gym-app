// 1. Estructura base del usuario
export interface User {
  id: string; // UUID
  email: string;
  role: "professional" | "student"; // ENUM literal
  name: string;
  avatar_url?: string; // Nullable
  created_at: string;
}

// 2. Roles del Profesional (Trainer, Nutriólogo, etc.)
export interface ProfessionalRole {
  id: number;
  name: "trainer" | "nutritionist";
}

// 3. Perfil del Profesional
export interface ProfessionalProfile {
  id: string; // UUID
  user_id: string;
  role_id: number;
  invite_code: string; // Código de vinculación (Ej: GYM-7X92)
  bio?: string;
  is_active: boolean;
}

// 4. Relación Alumno-Profesional (Tabla pivot)
export interface StudentRelation {
  id: string; // UUID
  student_id: string;
  professional_id: string;
  status: "active" | "paused";
  auto_progression: boolean;
  created_at: string;
}
