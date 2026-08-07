import { User, StudentRelation, ProfessionalProfile } from "@/interfaces/user";

// Roster temporal de alumnos para poder construir y probar el flujo de asignación
// de programas antes de que exista el backend.
//
// TODO: reemplazar por la lista real de alumnos vinculados al coach cuando esté
// el endpoint correspondiente (los alumnos se vinculan con el código de invitación
// de `professional_profiles.invite_code`, no se dan de alta desde aquí).
export const STUDENTS_ROSTER: User[] = [
  {
    id: "student-1",
    email: "ana.morales@example.com",
    role: "student",
    name: "Ana Morales",
    created_at: "2026-06-01T10:00:00Z",
  },
  {
    id: "student-2",
    email: "luis.herrera@example.com",
    role: "student",
    name: "Luis Herrera",
    created_at: "2026-06-14T10:00:00Z",
  },
  {
    id: "student-3",
    email: "carla.diaz@example.com",
    role: "student",
    name: "Carla Díaz",
    created_at: "2026-07-02T10:00:00Z",
  },
];

// TODO: reemplazar por el id del alumno autenticado cuando exista login real.
// Por ahora apunta al primer alumno del roster (mismo patrón placeholder que
// "coach-1" en programs/assign.tsx).
export const CURRENT_STUDENT_ID = "student-1";

// Seed inicial de relaciones Alumno-Coach (estado de acceso + método de pago +
// progresión automática) para los alumnos de STUDENTS_ROSTER. Se persiste en
// MMKV bajo "student_relations" la primera vez que se abre la pantalla de
// Alumnos (ver ensureRelationsSeeded en students.tsx), no se relee de aquí
// después de esa primera escritura.
export const DEFAULT_STUDENT_RELATIONS: StudentRelation[] = [
  {
    id: "relation-student-1",
    student_id: "student-1",
    professional_id: "coach-1",
    status: "active",
    payment_method: "digital",
    auto_progression: true,
    created_at: "2026-06-01T10:00:00Z",
  },
  {
    id: "relation-student-2",
    student_id: "student-2",
    professional_id: "coach-1",
    status: "active",
    payment_method: "cash",
    auto_progression: false,
    created_at: "2026-06-14T10:00:00Z",
  },
  {
    id: "relation-student-3",
    student_id: "student-3",
    professional_id: "coach-1",
    status: "paused",
    payment_method: "digital",
    auto_progression: false,
    created_at: "2026-07-02T10:00:00Z",
  },
];

// Seed inicial del perfil del coach (para el banner de código de invitación).
// "coach-1" sigue siendo el mismo placeholder hardcodeado que en el resto del
// código hasta que exista auth real.
export const DEFAULT_PROFESSIONAL_PROFILE: ProfessionalProfile = {
  id: "profile-coach-1",
  user_id: "coach-1",
  role_id: 1,
  invite_code: "GYM-K3M9",
  is_active: true,
};
