import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import {
  EmptyState,
  ExerciseThumb,
  Pill,
  Screen,
  ScreenHeader,
  ScreenScrollView,
} from "@/components/ui";

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const exercise = EXERCISES_CATALOG.find((ex) => ex.id === id);

  const imageUrl = exercise?.image_url ?? exercise?.gif_url;

  return (
    <Screen>
      <ScreenHeader
        variant="stacked"
        title=""
        left={{ label: "Cerrar", onPress: () => router.back() }}
      />

      {exercise ? (
        <ScreenScrollView
          withinTabs={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16 }}
        >
          <ExerciseThumb
            uri={imageUrl}
            size={112}
            className="mb-4 self-center"
          />

          <Text className="text-2xl font-black text-white text-center mb-3">
            {exercise.name}
          </Text>

          <View className="flex-row items-center justify-center flex-wrap gap-2 mb-6">
            <Pill label={exercise.body_part} variant="brand" />
            <Pill label={exercise.equipment} variant="neutral" />
            <Pill label={exercise.target} variant="neutral" />
          </View>

          <View className="mb-2">
            <Text className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-2">
              Instrucciones
            </Text>
            <Text className="text-neutral-300 text-sm leading-6 font-normal">
              {exercise.instructions ?? "Sin instrucciones disponibles todavía."}
            </Text>
          </View>
        </ScreenScrollView>
      ) : (
        <EmptyState
          variant="centered"
          icon="questionmark.circle"
          title="Ejercicio no encontrado"
        />
      )}
    </Screen>
  );
}
