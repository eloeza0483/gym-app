import { ScrollView, Text, View, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Image } from "expo-image";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import { colors } from "@/theme/tokens";

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const exercise = EXERCISES_CATALOG.find((ex) => ex.id === id);

  const imageUrl = exercise?.image_url ?? exercise?.gif_url;

  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <View className="flex-row items-center px-6 py-4 border-b border-ink-900">
          <TouchableOpacity onPress={() => router.back()}>
            <Text className="text-brand-400 font-bold text-sm">Cerrar</Text>
          </TouchableOpacity>
        </View>

        {exercise ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 }}
          >
            <View className="w-28 h-28 rounded-2xl bg-ink-800 items-center justify-center mb-4 overflow-hidden self-center">
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  style={{ width: 112, height: 112 }}
                  contentFit="cover"
                />
              ) : (
                <SymbolView
                  name="figure.strengthtraining.traditional"
                  tintColor={colors.brand}
                  size={48}
                />
              )}
            </View>

            <Text className="text-2xl font-black text-white text-center mb-3">
              {exercise.name}
            </Text>

            <View className="flex-row items-center justify-center flex-wrap gap-2 mb-6">
              <View className="bg-ink-900 border border-ink-800 rounded-full px-3 py-1">
                <Text className="text-[10px] text-brand-400 font-bold uppercase">
                  {exercise.body_part}
                </Text>
              </View>
              <View className="bg-ink-900 border border-ink-800 rounded-full px-3 py-1">
                <Text className="text-[10px] text-neutral-400 font-bold uppercase">
                  {exercise.equipment}
                </Text>
              </View>
              <View className="bg-ink-900 border border-ink-800 rounded-full px-3 py-1">
                <Text className="text-[10px] text-neutral-400 font-bold uppercase">
                  {exercise.target}
                </Text>
              </View>
            </View>

            <View className="mb-2">
              <Text className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2">
                Instrucciones
              </Text>
              <Text className="text-neutral-300 text-sm leading-6 font-normal">
                {exercise.instructions ?? "Sin instrucciones disponibles todavía."}
              </Text>
            </View>
          </ScrollView>
        ) : (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="text-neutral-500 text-sm text-center font-normal">
              Ejercicio no encontrado.
            </Text>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
