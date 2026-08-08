import { localStore } from "@/database/localStore";
import { DEFAULT_PROFESSIONAL_PROFILE } from "@/constants/students";
import { ProfessionalProfile } from "@/interfaces/user";

// Mismo patrón que `studentProfile.ts`: el seed vive en `constants/students.ts`,
// MMKV bajo "professional_profile" es la fuente de verdad una vez leído por
// primera vez. Antes esta lectura-con-seed estaba inline en
// `(coach)/(tabs)/students.tsx` (banner de código de invitación); centralizada
// acá para que Ajustes (Paso 19) escriba contra la misma lógica.
export function getProfessionalProfile(): ProfessionalProfile {
  const stored = localStore.getObject<ProfessionalProfile>("professional_profile");
  if (stored) return stored;

  localStore.set("professional_profile", DEFAULT_PROFESSIONAL_PROFILE);
  return DEFAULT_PROFESSIONAL_PROFILE;
}

export function updateProfessionalProfile(
  updates: Partial<Pick<ProfessionalProfile, "bio" | "role_id" | "theme_preset">>
): ProfessionalProfile {
  const updated = { ...getProfessionalProfile(), ...updates };
  localStore.set("professional_profile", updated);
  return updated;
}
