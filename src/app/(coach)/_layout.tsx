import { Stack } from "expo-router";
import { AccentThemeProvider } from "@/theme/ThemeContext";
import { DEFAULT_THEME_PRESET, isThemePresetId, type ThemePresetId } from "@/theme/themePresets";
import { getProfessionalProfile, updateProfessionalProfile } from "@/utils/professionalProfile";

function readInitialPreset(): ThemePresetId {
  const stored = getProfessionalProfile().theme_preset;
  return isThemePresetId(stored) ? stored : DEFAULT_THEME_PRESET;
}

export default function CoachLayout() {
  return (
    <AccentThemeProvider
      initialPresetId={readInitialPreset()}
      onChange={(id) => updateProfessionalProfile({ theme_preset: id })}
    >
    <Stack screenOptions={{ headerShown: false }}>
      {/* 1. Las pestañas principales del Coach */}
      <Stack.Screen name="(tabs)" />

      {/* 2. La pantalla de creación de plantillas que se apila encima */}
      <Stack.Screen name="templates/create" />

      {/* 3. La asignación de programa a un alumno (cola de rutinas) */}
      <Stack.Screen name="programs/assign" />

      {/* 3b. Configuración de auto-progresión por alumno (Paso 20) */}
      <Stack.Screen name="progression/configure" />

      {/* 4. Sheets nativos (Paso 16) — primer uso de `formSheet` en el repo.
          `sheetAllowedDetents` da drag + snap points reales, a diferencia del
          `Modal presentationStyle="pageSheet"` que reemplazan. */}
      <Stack.Screen
        name="templates/exercise-picker"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.5, 0.92],
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
        }}
      />
      <Stack.Screen
        name="programs/template-picker"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.5, 0.92],
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
        }}
      />
      {/* El editor de reglas arranca más alto que los dos pickers: es un
          formulario con teclado, no una lista para hojear. */}
      <Stack.Screen
        name="progression/rule-editor"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.6, 0.92],
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
        }}
      />
    </Stack>
    </AccentThemeProvider>
  );
}
