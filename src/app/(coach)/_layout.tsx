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
    </Stack>
  );
}
