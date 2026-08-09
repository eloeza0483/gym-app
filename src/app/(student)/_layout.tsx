import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { ResumeWorkoutBubble } from "@/components/ui/ResumeWorkoutBubble";
import { AccentThemeProvider } from "@/theme/ThemeContext";
import { DEFAULT_THEME_PRESET, isThemePresetId, type ThemePresetId } from "@/theme/themePresets";
import { CURRENT_STUDENT_ID } from "@/constants/students";
import { getStudentProfile, updateStudentProfile } from "@/utils/studentProfile";
import { findIncompleteSession } from "@/utils/workoutSession";
import WorkoutActivity from "@/widgets/WorkoutActivity";

// Se lee una sola vez al montar (el layout raíz del alumno vive todo el
// tiempo de la sesión) — el picker en el tab Perfil actualiza el estado del
// provider directo, sin pasar por otro remount de este layout.
function readInitialPreset(): ThemePresetId {
  const stored = getStudentProfile(CURRENT_STUDENT_ID)?.theme_preset;
  return isThemePresetId(stored) ? stored : DEFAULT_THEME_PRESET;
}

// Recuperación de huérfanas (Paso 22, Fase D): si el proceso nativo terminó
// entre `finishWorkoutSession`/`discardWorkoutSession` (que ya dejaron el
// modelo de datos consistente) y el `liveActivity.end()` que les sigue en
// `active.tsx` — o si la sesión se limpió por fuera de la app, ver la nota de
// entorno del 2026-08-06 en PROGRESS.md — puede quedar una Live Activity
// viva sin ninguna `WorkoutSession` incompleta detrás. El modelo solo admite
// una sesión incompleta a la vez por alumno, así que no hace falta cruzar
// por id: si no hay ninguna sesión incompleta, cualquier instancia que siga
// viva es huérfana por definición.
function recoverOrphanedLiveActivities() {
  if (Platform.OS !== "ios") return;
  try {
    if (findIncompleteSession(CURRENT_STUDENT_ID)) return;
    WorkoutActivity.getInstances().forEach((instance) => {
      instance.end("immediate").catch(() => {});
    });
  } catch {
    // Sin Live Activity que recuperar, la app sigue igual.
  }
}

export default function StudentLayout() {
  useEffect(() => {
    recoverOrphanedLiveActivities();
  }, []);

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
