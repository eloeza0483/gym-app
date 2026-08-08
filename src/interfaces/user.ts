// 1. Estructura base del usuario
export interface User {
  id: string; // UUID
  email: string;
  role: "professional" | "student"; // ENUM literal
  name: string;
  avatar_url?: string; // Nullable
  created_at: string;
  /**
   * Preferencia de color de acento PERSONAL (ThemePresetId en
   * src/theme/themePresets.ts) — distinta de `brand_color` de
   * `ProfessionalProfile`, que es la marca blanca del coach hacia sus
   * alumnos. Esta es solo la app de quien la eligió, nadie más la ve.
   */
  theme_preset?: string;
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
  brand_color?: string; // Marca blanca ligera: color de acento HEX (ej. "#FF5733")
  logo_url?: string; // Marca blanca ligera: logo mostrado en la app del alumno
  is_active: boolean;
  /** Preferencia de color de acento PERSONAL del coach — ver User.theme_preset. */
  theme_preset?: string;
}

// 4. Relación Alumno-Profesional (Tabla pivot)
export interface StudentRelation {
  id: string; // UUID
  student_id: string;
  professional_id: string;
  status: "active" | "paused";
  payment_method: "digital" | "cash"; // cómo paga mientras está activo; se preserva al pausar/reactivar
  auto_progression: boolean;
  created_at: string;
}
