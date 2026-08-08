import { View } from "react-native";
import { Stack } from "expo-router";
import { ResumeWorkoutBubble } from "@/components/ui/ResumeWorkoutBubble";

export default function StudentLayout() {
  return (
    <View className="flex-1">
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
    </View>
  );
}
