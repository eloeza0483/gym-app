import { Text, View } from "react-native";
import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { CURRENT_STUDENT_ID } from "@/constants/students";
import { DerivedPersonalRecord, DerivedPersonalRecordType } from "@/interfaces/workout";
import {
  getPersonalRecords,
  getSessionHistory,
  SessionHistoryEntry,
} from "@/utils/progressAggregation";
import {
  Card,
  EmptyState,
  Pill,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SectionLabel,
  SkeletonCard,
} from "@/components/ui";

const PR_TYPE_LABELS: Record<DerivedPersonalRecordType, string> = {
  max_weight: "Peso Máx.",
  est_1rm: "1RM Est.",
  volume: "Volumen",
  best: "Mejor Marca",
};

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

function formatShortDate(iso: string): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" }).format(
    new Date(iso)
  );
}

export default function ProgressScreen() {
  const router = useRouter();
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryEntry[]>([]);
  const [personalRecords, setPersonalRecords] = useState<DerivedPersonalRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Recarga al ganar foco: el alumno pudo haber terminado un entrenamiento y
  // vuelto a esta pestaña (mismo patrón que home.tsx).
  useFocusEffect(
    useCallback(() => {
      setSessionHistory(getSessionHistory(CURRENT_STUDENT_ID));
      setPersonalRecords(getPersonalRecords(CURRENT_STUDENT_ID));
      setIsLoading(false);
    }, [])
  );

  return (
    <Screen>
      <ScreenHeader variant="tab" title="Tu Progreso" className="px-6 pt-4" />

      {isLoading ? (
        <ScreenScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
          <SkeletonCard count={2} />
        </ScreenScrollView>
      ) : sessionHistory.length === 0 ? (
        <EmptyState
          variant="centered"
          icon="chart.line.uptrend.xyaxis"
          title="Aún no tienes entrenamientos registrados"
          description="Termina tu primer entrenamiento para ver tu historial y tus récords acá."
        />
      ) : (
        <ScreenScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
          <SectionLabel tone="brand">Récords Personales</SectionLabel>

          {personalRecords.length === 0 ? (
            <EmptyState
              variant="dashed"
              icon="trophy"
              title="Sin récords todavía"
              description="Completa series para empezar a marcar tus PRs."
              className="mt-3 mb-8"
            />
          ) : (
            <View className="mt-3 mb-8">
              {personalRecords.map((pr) => (
                <Card
                  key={`${pr.exerciseId}-${pr.prType}`}
                  padding="sm"
                  onPress={() => router.push(`/(student)/progress/exercise/${pr.exerciseId}`)}
                  className="flex-row justify-between items-center mb-3"
                >
                  <View className="flex-1 pr-4">
                    <Text className="text-white font-bold text-sm mb-1" numberOfLines={1}>
                      {pr.exerciseName}
                    </Text>
                    <View className="flex-row items-center gap-2">
                      <Pill label={PR_TYPE_LABELS[pr.prType]} variant="brand" />
                      <Text className="text-[10px] text-neutral-500 font-normal">
                        {formatShortDate(pr.achievedAt)}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-white font-black text-base">{formatPrValue(pr)}</Text>
                </Card>
              ))}
            </View>
          )}

          <SectionLabel tone="brand">Historial de Sesiones</SectionLabel>

          <Card padding="none" className="mt-3">
            {sessionHistory.map((entry, idx, arr) => (
              <View
                key={entry.sessionId}
                className={`flex-row items-center justify-between px-4 py-3 ${
                  idx !== arr.length - 1 ? "border-b border-ink-800" : ""
                }`}
              >
                <View className="flex-1 pr-3">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-white text-sm font-semibold" numberOfLines={1}>
                      {entry.name}
                    </Text>
                    {entry.isFreestyle ? <Pill label="Libre" variant="neutral" /> : null}
                  </View>
                  <Text className="text-neutral-500 text-xs font-normal mt-0.5">
                    {entry.exerciseCount}{" "}
                    {entry.exerciseCount === 1 ? "ejercicio" : "ejercicios"} ·{" "}
                    {entry.totalSets} series
                  </Text>
                </View>
                <Text className="text-neutral-400 text-xs font-normal">
                  {formatShortDate(entry.completedAt)}
                </Text>
              </View>
            ))}
          </Card>
        </ScreenScrollView>
      )}
    </Screen>
  );
}
