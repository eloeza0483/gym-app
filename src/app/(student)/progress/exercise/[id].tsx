import { Text, View } from "react-native";
import { useCallback, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { LineChart } from "react-native-gifted-charts";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import { CURRENT_STUDENT_ID } from "@/constants/students";
import { DerivedPersonalRecord, DerivedPersonalRecordType } from "@/interfaces/workout";
import {
  getLoadEvolutionForExercise,
  getPersonalRecordHistory,
  LoadEvolutionPoint,
} from "@/utils/progressAggregation";
import { colors, trackingTypeColors } from "@/theme/tokens";
import { Card, EmptyState, Screen, ScreenHeader, ScreenScrollView, SectionLabel } from "@/components/ui";

const PR_TYPE_LABELS: Record<DerivedPersonalRecordType, string> = {
  max_weight: "Peso Máximo",
  est_1rm: "1RM Estimado",
  volume: "Volumen",
  best: "Mejor Marca",
};

function formatShortDate(iso: string): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" }).format(
    new Date(iso)
  );
}

function formatPrValue(pr: DerivedPersonalRecord): string {
  switch (pr.trackingType) {
    case "duration":
      return `${Math.round(pr.value)} s`;
    case "distance":
      return `${Math.round(pr.value)} m`;
    case "bodyweight_assisted":
      return `${Math.round(pr.value)} reps`;
    default:
      return `${Math.round(pr.value)} kg`;
  }
}

export default function ExerciseProgressScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const exercise = EXERCISES_CATALOG.find((ex) => ex.id === id);
  const trackingType = exercise?.tracking_type ?? "weight_reps";

  const [evolution, setEvolution] = useState<LoadEvolutionPoint[]>([]);
  const [progressions, setProgressions] = useState<
    Partial<Record<DerivedPersonalRecordType, DerivedPersonalRecord[]>>
  >({});

  useFocusEffect(
    useCallback(() => {
      setEvolution(getLoadEvolutionForExercise(CURRENT_STUDENT_ID, id));

      const prTypes: DerivedPersonalRecordType[] =
        trackingType === "weight_reps" ? ["max_weight", "est_1rm", "volume"] : ["best"];

      const next: Partial<Record<DerivedPersonalRecordType, DerivedPersonalRecord[]>> = {};
      for (const prType of prTypes) {
        next[prType] = getPersonalRecordHistory(CURRENT_STUDENT_ID, id, prType);
      }
      setProgressions(next);
    }, [id, trackingType])
  );

  const lineColor = trackingTypeColors[trackingType];

  return (
    <Screen>
      <ScreenHeader
        variant="stacked"
        title={exercise?.name ?? "Ejercicio"}
        left={{ label: "Cerrar", onPress: () => router.back() }}
      />

      {evolution.length === 0 ? (
        <EmptyState
          variant="centered"
          icon="chart.line.uptrend.xyaxis"
          title="Sin datos suficientes"
          description="Registra este ejercicio en un entrenamiento para ver su evolución."
        />
      ) : (
        <ScreenScrollView
          withinTabs={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16 }}
        >
          <Card padding="md">
            <LineChart
              data={evolution.map((point) => ({
                value: point.value,
                label: formatShortDate(point.date),
              }))}
              color={lineColor}
              thickness={3}
              height={140}
              noOfSections={3}
              yAxisTextStyle={{ color: colors.textMuted }}
              xAxisLabelTextStyle={{ color: colors.textMuted, fontSize: 10 }}
              rulesColor={colors.border}
              xAxisColor={colors.border}
              yAxisColor={colors.border}
            />
          </Card>

          {(Object.entries(progressions) as [DerivedPersonalRecordType, DerivedPersonalRecord[]][]).map(
            ([prType, history]) => (
              <View key={prType} className="mt-6">
                <SectionLabel tone="muted">{PR_TYPE_LABELS[prType]}</SectionLabel>

                {history.length === 0 ? (
                  <Text className="text-neutral-500 text-xs font-normal mt-2">
                    Sin récord todavía.
                  </Text>
                ) : (
                  <Card padding="none" className="mt-3">
                    {[...history].reverse().map((pr, idx, arr) => (
                      <View
                        key={`${pr.sessionId}-${pr.achievedAt}`}
                        className={`flex-row items-center justify-between px-4 py-3 ${
                          idx !== arr.length - 1 ? "border-b border-ink-800" : ""
                        }`}
                      >
                        <Text className="text-neutral-400 text-xs font-normal">
                          {formatShortDate(pr.achievedAt)}
                        </Text>
                        <Text className="text-white text-sm font-bold">{formatPrValue(pr)}</Text>
                      </View>
                    ))}
                  </Card>
                )}
              </View>
            )
          )}
        </ScreenScrollView>
      )}
    </Screen>
  );
}
