import { User } from "@/interfaces/user";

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
