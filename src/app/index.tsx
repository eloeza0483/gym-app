import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { Text, View } from "react-native";
import { Button, Card, Screen } from "@/components/ui";
import { colors } from "@/theme/tokens";
import { localStore } from "../database/localStore";

export default function HomeScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 bg-ink-950">
      {/* StatusBar configura la barra superior del iPhone (hora, batería) en color blanco */}
      <StatusBar style="light" />

      <Screen edges={["top", "bottom", "left", "right"]} className="justify-between px-6 py-8">
        {/* Sección del Logo y Encabezado */}
        <View className="items-center mt-12">
          <View className="bg-brand-500/10 border border-brand-500/20 p-5 rounded-3xl mb-4">
            <SymbolView
              name="figure.strengthtraining.traditional"
              tintColor={colors.brand}
              size={44}
            />
          </View>
          <Text className="text-3xl font-black text-white tracking-tight">
            GYM<Text className="text-brand-400">TRACK</Text>
          </Text>
          <Text className="text-neutral-400 text-center mt-2 text-sm max-w-[280px] font-normal">
            Registra tus series, progresa con tu coach y supera tus récords
            personales.
          </Text>
        </View>

        {/* Sección de Tarjetas de Información Rápida (Beneficios) */}
        <View className="gap-4 my-8">
          <Card padding="sm" radius="lg" className="flex-row items-center gap-4">
            <SymbolView name="bolt.fill" tintColor={colors.brand} size={24} />
            <View className="flex-1">
              <Text className="text-white font-bold text-sm">
                Offline-First
              </Text>
              <Text className="text-neutral-400 text-xs font-normal">
                Entrena en cualquier sótano. Tus datos se guardan al instante.
              </Text>
            </View>
          </Card>

          <Card padding="sm" radius="lg" className="flex-row items-center gap-4">
            <SymbolView name="chart.line.uptrend.xyaxis" tintColor={colors.brand} size={24} />
            <View className="flex-1">
              <Text className="text-white font-bold text-sm">
                Sobrecarga Progresiva
              </Text>
              <Text className="text-neutral-400 text-xs font-normal">
                Mira tu historial de cargas de la semana pasada mientras
                entrenas.
              </Text>
            </View>
          </Card>
        </View>

        {/* Sección de Botones de Acción */}
        <View className="gap-3">
          <Button
            label="Ingresar como Alumno"
            variant="primary"
            onPress={() => {
              localStore.set("user_role", "student");
              router.replace("/(student)/(tabs)/home");
            }}
          />

          <Button
            label="Acceso Entrenador"
            variant="secondary"
            onPress={() => {
              localStore.set("user_role", "coach");
              router.replace("/(coach)/(tabs)/dashboard");
            }}
          />
        </View>
      </Screen>
    </View>
  );
}
