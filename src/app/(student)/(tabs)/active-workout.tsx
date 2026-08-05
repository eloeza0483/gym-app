import { useCallback, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { CURRENT_STUDENT_ID } from "@/constants/students";
import { WorkoutSession } from "@/interfaces/workout";
import { findIncompleteSession } from "@/utils/workoutSession";

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const [incompleteSession, setIncompleteSession] = useState<WorkoutSession | null>(
    null
  );

  useFocusEffect(
    useCallback(() => {
      setIncompleteSession(findIncompleteSession(CURRENT_STUDENT_ID) ?? null);
    }, [])
  );

  const handleResume = () => {
    if (!incompleteSession) return;
    router.push(`/(student)/workout/active?sessionId=${incompleteSession.id}`);
  };

  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1 px-6 justify-center items-center">
        <SymbolView name="figure.strengthtraining.traditional" tintColor="#27C8F5" size={40} />
        {incompleteSession ? (
          <>
            <Text className="text-white font-bold text-lg mt-4 text-center">
              Tienes un entrenamiento en curso
            </Text>
            <Text className="text-neutral-500 text-sm text-center mt-2 max-w-[260px]">
              {incompleteSession.name}
            </Text>
            <TouchableOpacity
              onPress={handleResume}
              activeOpacity={0.85}
              className="bg-brand-500 py-3.5 px-8 rounded-2xl flex-row justify-center items-center mt-6 shadow-lg shadow-brand-500/20"
            >
              <SymbolView name="play.fill" tintColor="#000000" size={16} />
              <Text className="text-ink-950 font-black text-sm uppercase tracking-wider ml-2">
                Continuar Entrenamiento
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text className="text-white font-bold text-lg mt-4 text-center">
              Modo Entrenamiento
            </Text>
            <Text className="text-neutral-500 text-sm text-center mt-2 max-w-[260px]">
              Comienza tu entrenamiento desde la pestaña Inicio para registrar
              tus series en vivo.
            </Text>
          </>
        )}
      </SafeAreaView>
    </View>
  );
}
