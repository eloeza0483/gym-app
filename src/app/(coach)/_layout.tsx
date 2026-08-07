import { Stack } from "expo-router";

export default function CoachLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* 1. Las pestañas principales del Coach */}
      <Stack.Screen name="(tabs)" />
      
      {/* 2. La pantalla de creación de plantillas que se apila encima */}
      <Stack.Screen name="templates/create" />

      {/* 3. La asignación de programa a un alumno (cola de rutinas) */}
      <Stack.Screen name="programs/assign" />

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
    </Stack>
  );
}
