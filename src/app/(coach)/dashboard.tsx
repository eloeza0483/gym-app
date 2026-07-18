import { useRouter } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { localStore } from "../../database/localStore";

export default function CoachDashboardScreen() {
  const router = useRouter();

  const handleLogout = () => {
    localStore.delete("user_role");
    router.replace("/");
  };

  return (
    <View className="flex-1 bg-neutral-950">
      <SafeAreaView className="flex-1 px-6 justify-center items-center">
        <Text className="text-4xl">👑</Text>
        <Text className="text-2xl font-black text-white mt-4 text-center">
          ¡Hola, Coach!
        </Text>
        <Text className="text-neutral-400 text-center mt-2 text-sm max-w-[280px]">
          Este es tu centro de control. Aquí podrás pausar accesos, ver
          progresiones y crear rutinas.
        </Text>

        {/* Botón temporal de logout para pruebas */}
        <TouchableOpacity
          onPress={handleLogout}
          className="mt-10 bg-red-600 px-6 py-3 rounded-xl"
        >
          <Text className="text-white font-bold">🚪 Cerrar Sesión</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}
