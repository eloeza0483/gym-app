import { Text, View } from "react-native";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";

export interface ActivityHeatmapProps {
  /** `getActivityByDate(studentId)` de `progressAggregation.ts`: fecha `YYYY-MM-DD` -> sesiones ese día. */
  data: Record<string, number>;
  /** Columnas hacia atrás desde la semana actual. */
  weeks?: number;
}

const CELL_SIZE = 14;
const CELL_GAP = 3;

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Grid de actividad estilo "contribution graph" (Github/Claude usage) — cada
 * columna es una semana, cada celda un día, más oscuro/claro según si hubo
 * sesión. La última columna siempre termina en la semana de hoy.
 *
 * Usa el color de acento del usuario (`useAccentTheme`) en vez de cian fijo,
 * para que el heatmap se sienta parte del mismo tema que el resto del Home.
 */
export function ActivityHeatmap({ data, weeks = 12 }: ActivityHeatmapProps) {
  const accent = useAccentTheme();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Alinea la última columna al domingo de la semana actual, para que las 7
  // filas siempre representen lunes→domingo completos.
  const daysSinceSunday = today.getDay();
  const gridEnd = new Date(today);
  gridEnd.setDate(gridEnd.getDate() + (6 - daysSinceSunday));

  const totalDays = weeks * 7;
  const gridStart = new Date(gridEnd);
  gridStart.setDate(gridStart.getDate() - (totalDays - 1));

  const columns: Date[][] = [];
  for (let w = 0; w < weeks; w++) {
    const column: Date[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(gridStart);
      cellDate.setDate(cellDate.getDate() + w * 7 + d);
      column.push(cellDate);
    }
    columns.push(column);
  }

  let activeDays = 0;
  for (const key of Object.keys(data)) {
    const parsed = new Date(key);
    if (parsed >= gridStart && parsed <= gridEnd && data[key] > 0) activeDays++;
  }

  return (
    <View>
      <View className="flex-row" style={{ gap: CELL_GAP }}>
        {columns.map((column, colIdx) => (
          <View key={colIdx} style={{ gap: CELL_GAP }}>
            {column.map((cellDate, rowIdx) => {
              const key = toDateKey(cellDate);
              const count = data[key] ?? 0;
              const isFuture = cellDate > today;
              const backgroundColor = isFuture
                ? "transparent"
                : count > 0
                  ? accent.brand
                  : colors.surfaceElevated;
              return (
                <View
                  key={rowIdx}
                  style={{
                    width: CELL_SIZE,
                    height: CELL_SIZE,
                    borderRadius: 4,
                    backgroundColor,
                    opacity: count >= 2 ? 1 : count === 1 ? 0.8 : 1,
                  }}
                />
              );
            })}
          </View>
        ))}
      </View>
      <Text className="text-neutral-500 text-xs font-normal mt-3">
        {activeDays === 0
          ? "Aún sin entrenamientos en las últimas semanas"
          : `${activeDays} ${activeDays === 1 ? "día activo" : "días activos"} en las últimas ${weeks} semanas`}
      </Text>
    </View>
  );
}
