import { Stack } from "expo-router";
import { ResumeWorkoutBubble } from "@/components/ui/ResumeWorkoutBubble";
import { AccentThemeProvider } from "@/theme/ThemeContext";
import { DEFAULT_THEME_PRESET, isThemePresetId, type ThemePresetId } from "@/theme/themePresets";
import { CURRENT_STUDENT_ID } from "@/constants/students";
import { getStudentProfile, updateStudentProfile } from "@/utils/studentProfile";

// Se lee una sola vez al montar (el layout raíz del alumno vive todo el
// tiempo de la sesión) — el picker en el tab Perfil actualiza el estado del
// provider directo, sin pasar por otro remount de este layout.
function readInitialPreset(): ThemePresetId {
  const stored = getStudentProfile(CURRENT_STUDENT_ID)?.theme_preset;
  return isThemePresetId(stored) ? stored : DEFAULT_THEME_PRESET;
}

export default function StudentLayout() {
  return (
    <AccentThemeProvider
      initialPresetId={readInitialPreset()}
      onChange={(id) => updateStudentProfile(CURRENT_STUDENT_ID, { theme_preset: id })}
    >
      <Stack screenOptions={{ headerShown: false }}>
        {/* 1. Las pestañas principales del Alumno */}
        <Stack.Screen name="(tabs)" />

        {/* 2. El Modo Entrenamiento, que se apila encima de las pestañas */}
        <Stack.Screen name="workout/active" />

        {/* 3. Biblioteca de ejercicios (buscador de solo lectura) */}
        <Stack.Screen name="exercises/library" />
        <Stack.Screen name="exercises/[id]" />

        {/* 4. Detalle de progreso de un ejercicio (evolución + PRs) */}
        <Stack.Screen name="progress/exercise/[id]" />
      </Stack>

      {/* Burbuja flotante para retomar un entrenamiento en curso, visible
          sobre cualquier pestaña (se oculta sola dentro de workout/active). */}
      <ResumeWorkoutBubble />
    </AccentThemeProvider>
  );
}
