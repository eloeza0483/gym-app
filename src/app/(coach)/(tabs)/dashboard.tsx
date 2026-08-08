import { Text, View } from "react-native";
import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import { CoachDashboardStats, getCoachDashboardStats } from "@/utils/coachDashboard";
import {
  Card,
  EmptyState,
  Pill,
  PressableScale,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SectionLabel,
  SkeletonCard,
} from "@/components/ui";

function formatDaysSince(days: number | null): string {
  if (days === null) return "Nunca entrenó";
  if (days === 0) return "Entrenó hoy";
  if (days === 1) return "Hace 1 día";
  return `Hace ${days} días`;
}

export default function CoachDashboardScreen() {
  const accent = useAccentTheme();
  const router = useRouter();
  const [stats, setStats] = useState<CoachDashboardStats | null>(null);

  // Recarga al ganar foco: el coach vuelve aquí después de que un alumno
  // entrena o de cambiar el estado de una relación (mismo patrón que students.tsx).
  useFocusEffect(
    useCallback(() => {
      setStats(getCoachDashboardStats());
    }, [])
  );

  return (
    <Screen>
      <ScreenHeader variant="tab" title="Panel" subtitle="Resumen de tu equipo" className="px-6 pt-4" />

      {!stats ? (
        <ScreenScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
          <SkeletonCard count={2} />
        </ScreenScrollView>
      ) : (
        <ScreenScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
          <View className="flex-row gap-3 mb-6">
            <Card padding="md" className="flex-1 items-center">
              <Text className="text-white text-3xl font-black">{stats.activeStudentsCount}</Text>
              <Text className="text-neutral-500 text-[11px] font-semibold uppercase tracking-wider mt-1 text-center">
                Alumnos Activos
              </Text>
            </Card>
            <Card padding="md" className="flex-1 items-center">
              <Text className="text-white text-3xl font-black">
                {stats.trainedThisWeekCount}
                <Text className="text-neutral-500 text-lg font-bold">/{stats.activeStudentsCount}</Text>
              </Text>
              <Text className="text-neutral-500 text-[11px] font-semibold uppercase tracking-wider mt-1 text-center">
                Entrenaron Esta Semana
              </Text>
            </Card>
          </View>

          <SectionLabel tone="brand">Accesos Rápidos</SectionLabel>
          <View className="flex-row gap-3 mt-3 mb-8">
            <PressableScale
              onPress={() => router.push("/(coach)/templates/create")}
              className="flex-1 bg-ink-900 border border-ink-800 rounded-2xl px-4 py-4 items-center"
            >
              <SymbolView name="doc.badge.plus" tintColor={accent.brand} size={20} />
              <Text className="text-white text-xs font-bold mt-2 text-center">Nueva Plantilla</Text>
            </PressableScale>
            <PressableScale
              onPress={() => router.push("/(coach)/(tabs)/students")}
              className="flex-1 bg-ink-900 border border-ink-800 rounded-2xl px-4 py-4 items-center"
            >
              <SymbolView name="person.2.fill" tintColor={accent.brand} size={20} />
              <Text className="text-white text-xs font-bold mt-2 text-center">Ver Alumnos</Text>
            </PressableScale>
          </View>

          {/* Solo aparece cuando hay algo que atender: una lista vacía de
              "progresiones al tope" no le dice nada al coach, a diferencia de
              "Necesitan Atención", donde el vacío SÍ es una buena noticia. */}
          {stats.cappedProgressions.length > 0 && (
            <>
              <SectionLabel tone="brand">Progresiones al Límite</SectionLabel>
              <Card padding="none" className="mt-3 mb-8">
                {stats.cappedProgressions.map((progression, idx, arr) => (
                  <View
                    key={progression.ruleId}
                    className={`px-4 py-3 ${
                      idx !== arr.length - 1 ? "border-b border-ink-800" : ""
                    }`}
                  >
                    <View className="flex-row items-center justify-between">
                      <Text className="text-white text-sm font-semibold flex-1 pr-2" numberOfLines={1}>
                        {progression.studentName}
                      </Text>
                      <Pill variant="warning" label={`Tope ${progression.cap} kg`} />
                    </View>
                    <Text className="text-neutral-500 text-[11px] mt-1 font-normal" numberOfLines={1}>
                      {progression.exerciseName} · toca revisar la carga
                    </Text>
                  </View>
                ))}
              </Card>
            </>
          )}

          <SectionLabel tone="brand">Necesitan Atención</SectionLabel>
          {stats.needsAttention.length === 0 ? (
            <EmptyState
              variant="dashed"
              icon="checkmark.circle"
              title="Todo al día"
              description="Ningún alumno activo lleva más de una semana sin entrenar."
              className="mt-3 mb-8"
            />
          ) : (
            <Card padding="none" className="mt-3 mb-8">
              {stats.needsAttention.map((activity, idx, arr) => (
                <View
                  key={activity.studentId}
                  className={`flex-row items-center justify-between px-4 py-3 ${
                    idx !== arr.length - 1 ? "border-b border-ink-800" : ""
                  }`}
                >
                  <Text className="text-white text-sm font-semibold flex-1 pr-2" numberOfLines={1}>
                    {activity.name}
                  </Text>
                  <Pill variant="danger" label={formatDaysSince(activity.daysSinceLastSession)} />
                </View>
              ))}
            </Card>
          )}
        </ScreenScrollView>
      )}
    </Screen>
  );
}
