import { localStore } from "@/database/localStore";
import { STUDENTS_ROSTER } from "@/constants/students";
import { User } from "@/interfaces/user";

// Perfil editable del alumno (nombre + foto), en la misma línea que
// `ensureRelationsSeeded` en `(coach)/(tabs)/students.tsx`: STUDENTS_ROSTER es
// el seed de solo lectura, MMKV bajo "student_profiles" es la fuente de
// verdad una vez que el alumno edita algo.
function ensureProfilesSeeded(existing: User[]): User[] {
  const missing = STUDENTS_ROSTER.filter(
    (s) => !existing.some((p) => p.id === s.id)
  );
  if (missing.length === 0) return existing;
  return [...existing, ...missing];
}

function readProfiles(): User[] {
  const stored = localStore.getObject<User[]>("student_profiles") || [];
  const profiles = ensureProfilesSeeded(stored);
  if (profiles.length !== stored.length) {
    localStore.set("student_profiles", profiles);
  }
  return profiles;
}

export function getStudentProfile(studentId: string): User | undefined {
  return readProfiles().find((p) => p.id === studentId);
}

export function updateStudentProfile(
  studentId: string,
  updates: Partial<Pick<User, "name" | "avatar_url" | "theme_preset">>
): User | undefined {
  const profiles = readProfiles();
  const updated = profiles.map((p) =>
    p.id === studentId ? { ...p, ...updates } : p
  );
  localStore.set("student_profiles", updated);
  return updated.find((p) => p.id === studentId);
}
