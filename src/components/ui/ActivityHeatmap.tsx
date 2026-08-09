import { useState } from "react";
import { LayoutChangeEvent, Text, View } from "react-native";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";

export interface ActivityHeatmapProps {
  /** `getActivityByDate(studentId)` de `progressAggregation.ts`: fecha `YYYY-MM-DD` -> sesiones ese día. */
  data: Record<string, number>;
}

const CELL_GAP = 3;
const DAY_LABEL_WIDTH = 20;
const PREFERRED_WEEKS = 8;
// 14px es el techo, no un valor fijo: es el tamaño que Ernesto ya aprobó en
// dispositivo real (con una rutina de varios ejercicios empujando el resto de
// la pantalla hacia abajo, cuadritos más grandes volvían a tapar
// `ResumeWorkoutBubble` sin necesidad de scroll — ver conversación
// 2026-08-08). El ancho SÍ debe llenarse siempre; para lograrlo sin subir la
// altura, se agregan semanas de más en vez de agrandar el cuadrito.
const MAX_CELL_SIZE = 14;
const MIN_CELL_SIZE = 10;

const MONTH_LABELS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Calcula semanas (columnas) y tamaño de cuadrito para llenar exactamente el
 * ancho disponible sin superar `MAX_CELL_SIZE` de alto (7 filas fijas, así
 * que el alto de la tarjeta depende 100% de este número).
 *
 * Parte de `PREFERRED_WEEKS` y calcula el cuadrito que llena ese ancho
 * exacto. Si ese cuadrito excede el techo, agrega columnas (más meses de
 * historial) hasta que quepa — el ancho sigue lleno al 100%, solo que con más
 * semanas de las preferidas, nunca con un cuadrito más grande que el techo.
 */
function computeGridLayout(availableWidth: number): { weeks: number; cellSize: number } {
  if (availableWidth <= 0) {
    return { weeks: PREFERRED_WEEKS, cellSize: MIN_CELL_SIZE };
  }

  const cellSizeAtPreferredWeeks =
    (availableWidth - (PREFERRED_WEEKS - 1) * CELL_GAP) / PREFERRED_WEEKS;

  if (cellSizeAtPreferredWeeks <= MAX_CELL_SIZE) {
    return {
      weeks: PREFERRED_WEEKS,
      cellSize: Math.max(MIN_CELL_SIZE, cellSizeAtPreferredWeeks),
    };
  }

  const weeks = Math.max(
    PREFERRED_WEEKS,
    Math.ceil((availableWidth + CELL_GAP) / (MAX_CELL_SIZE + CELL_GAP)),
  );
  return { weeks, cellSize: (availableWidth - (weeks - 1) * CELL_GAP) / weeks };
}

/**
 * Grid de actividad estilo "contribution graph" (Github/Claude usage) — cada
 * columna es una semana (domingo→sábado, no lunes→domingo pese al nombre de
 * la variable `daysSinceSunday`: `gridEnd` siempre cae en sábado), cada celda
 * un día, más oscuro/claro según si hubo sesión. La última columna siempre
 * termina en la semana de hoy.
 *
 * El tamaño de cuadrito y el número de columnas se derivan del ancho
 * disponible (`onLayout`) vía `computeGridLayout`, no de props fijos — así la
 * grilla siempre ocupa el ancho completo de la tarjeta sin volverse tan alta
 * como para montarse sobre la burbuja de "Continuar Entrenamiento".
 *
 * Usa el color de acento del usuario (`useAccentTheme`) en vez de cian fijo,
 * para que el heatmap se sienta parte del mismo tema que el resto del Home.
 */
export function ActivityHeatmap({ data }: ActivityHeatmapProps) {
  const accent = useAccentTheme();
  const [containerWidth, setContainerWidth] = useState(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  };

  const { weeks, cellSize } = computeGridLayout(containerWidth - DAY_LABEL_WIDTH);
  const columnStep = cellSize + CELL_GAP;

  // Fila 0 = domingo. Solo se etiquetan lun/mié/vie, mismo criterio que
  // GitHub, para no saturar la columna angosta.
  const dayRowLabels = ["", "L", "", "M", "", "V", ""];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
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

  // Etiqueta de mes solo en la primera columna que cae en ese mes (estilo
  // GitHub: el mes "flota" sobre el tramo de semanas que le pertenece).
  function monthLabelForColumn(colIdx: number): string | null {
    const month = columns[colIdx][0].getMonth();
    const prevMonth = colIdx > 0 ? columns[colIdx - 1][0].getMonth() : null;
    return month !== prevMonth ? MONTH_LABELS[month] : null;
  }

  return (
    <View onLayout={handleLayout}>
      <View style={{ height: 12, marginLeft: DAY_LABEL_WIDTH }}>
        {columns.map((column, colIdx) => {
          const label = monthLabelForColumn(colIdx);
          if (!label) return null;
          // Posición absoluta en vez de una celda con `width: cellSize`: el
          // mes ("ago") no cabe en un cuadrito angosto y envolvía a dos
          // líneas. Al flotar sobre la grilla puede desbordar hacia la
          // derecha sin empujar las columnas siguientes.
          return (
            <Text
              key={colIdx}
              className="text-neutral-500 text-[10px] font-medium"
              numberOfLines={1}
              style={{ position: "absolute", left: colIdx * columnStep }}
            >
              {label}
            </Text>
          );
        })}
      </View>
      <View className="flex-row mt-1" style={{ gap: CELL_GAP }}>
        <View style={{ width: DAY_LABEL_WIDTH, gap: CELL_GAP }}>
          {dayRowLabels.map((label, rowIdx) => (
            <Text
              key={rowIdx}
              className="text-neutral-500 text-[9px] font-medium"
              style={{ height: cellSize, lineHeight: cellSize }}
            >
              {label}
            </Text>
          ))}
        </View>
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
                    width: cellSize,
                    height: cellSize,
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
      <Text className="text-neutral-500 text-xs font-normal mt-1">
        {activeDays === 0
          ? "Aún sin entrenamientos en las últimas semanas"
          : `${activeDays} ${activeDays === 1 ? "día activo" : "días activos"} en las últimas ${weeks} semanas`}
      </Text>
    </View>
  );
}
