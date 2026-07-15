import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function StudentHomeScreen() {
  return (
    <View className="flex-1 bg-neutral-950">
      <SafeAreaView className="flex-1 px-6 justify-center items-center">
        <Text className="text-4xl">👋</Text>
        <Text className="text-2xl font-black text-white mt-4 text-center">
          ¡Hola, Alumno!
        </Text>
        <Text className="text-neutral-400 text-center mt-2 text-sm max-w-[280px]">
          Esta será tu pantalla principal de entrenamiento. Muy pronto
          cargaremos tu rutina aquí.
        </Text>
      </SafeAreaView>
    </View>
  );
}
