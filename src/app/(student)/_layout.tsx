import { Stack } from "expo-router";

export default function StudentLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* 1. Las pestañas principales del Alumno */}
      <Stack.Screen name="(tabs)" />

      {/* 2. El Modo Entrenamiento, que se apila encima de las pestañas */}
      <Stack.Screen name="workout/active" />
    </Stack>
  );
}
