import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { localStore } from "../database/localStore";

export default function HomeScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 bg-neutral-950">
      {/* StatusBar configura la barra superior del iPhone (hora, batería) en color blanco */}
      <StatusBar style="light" />

      <SafeAreaView className="flex-1 justify-between px-6 py-8">
        {/* Sección del Logo y Encabezado */}
        <View className="items-center mt-12">
          <View className="bg-emerald-500/10 border border-emerald-500/20 p-5 rounded-3xl mb-4">
            <Text className="text-5xl">🏋️‍♂️</Text>
          </View>
          <Text className="text-3xl font-black text-white tracking-tight">
            GYM<Text className="text-emerald-400">TRACK</Text>
          </Text>
          <Text className="text-neutral-400 text-center mt-2 text-sm max-w-[280px]">
            Registra tus series, progresa con tu coach y supera tus récords
            personales.
          </Text>
        </View>

        {/* Sección de Tarjetas de Información Rápida (Beneficios) */}
        <View className="space-y-4 my-8">
          <View className="bg-neutral-900/60 border border-neutral-900 p-4 rounded-2xl flex-row items-center gap-4">
            <Text className="text-2xl">⚡</Text>
            <View className="flex-1">
              <Text className="text-white font-bold text-sm">
                Offline-First
              </Text>
              <Text className="text-neutral-400 text-xs">
                Entrena en cualquier sótano. Tus datos se guardan al instante.
              </Text>
            </View>
          </View>

          <View className="bg-neutral-900/60 border border-neutral-900 p-4 rounded-2xl flex-row items-center gap-4 mt-3">
            <Text className="text-2xl">📈</Text>
            <View className="flex-1">
              <Text className="text-white font-bold text-sm">
                Sobrecarga Progresiva
              </Text>
              <Text className="text-neutral-400 text-xs">
                Mira tu historial de cargas de la semana pasada mientras
                entrenas.
              </Text>
            </View>
          </View>
        </View>

        {/* Sección de Botones de Acción */}
        <View className="space-y-3">
          <TouchableOpacity
            activeOpacity={0.8}
            className="bg-emerald-500 py-4 rounded-xl items-center justify-center shadow-lg shadow-emerald-500/20 mb-3"
            onPress={() => {
              localStore.set("user_role", "student");
              router.replace("/(student)/home");
            }}
          >
            <Text className="text-neutral-950 font-extrabold text-base">
              Ingresar como Alumno
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            className="bg-neutral-900 border border-neutral-800 py-4 rounded-xl items-center justify-center"
            onPress={() => {
              localStore.set("user_role", "coach");
              router.replace("/(coach)/(tabs)/dashboard");
            }}
          >
            <Text className="text-white font-bold text-base">
              Acceso Entrenador
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}
