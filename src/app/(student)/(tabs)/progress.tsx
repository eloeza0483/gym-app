import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { colors } from "@/theme/tokens";

// Placeholder: historial de cargas y récords personales (PRs) están
// planeados en el roadmap pero aún no se construyen.
export default function ProgressScreen() {
  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1 px-6 justify-center items-center">
        <SymbolView name="chart.line.uptrend.xyaxis" tintColor={colors.brand} size={40} />
        <Text className="text-white font-bold text-lg mt-4 text-center">
          Tu Progreso
        </Text>
        <Text className="text-neutral-500 text-sm text-center mt-2 max-w-[260px] font-normal">
          Aquí verás tu historial de cargas y tus récords personales próximamente.
        </Text>
      </SafeAreaView>
    </View>
  );
}
