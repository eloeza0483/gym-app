/**
 * Primitivos de UI del sistema de diseño (Paso 14.4).
 *
 * Importa siempre desde acá (`@/components/ui`), no desde el archivo suelto:
 * mantiene un solo punto de entrada y hace obvio en un diff cuándo una
 * pantalla se sale del sistema.
 *
 * Regla general de `className`: úsalo para layout externo (márgenes, `flex-1`,
 * `self-*`), no para repintar el primitivo. NativeWind resuelve conflictos por
 * orden en la hoja de estilos, no por orden en el atributo, así que pisar
 * `p-5` con `p-8` da un resultado que no controlas. Si una variante te falta,
 * agrégala al primitivo.
 */

export { ActivityHeatmap, type ActivityHeatmapProps } from "./ActivityHeatmap";
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "./Button";
export { Card, type CardPadding, type CardProps, type CardRadius, type CardVariant } from "./Card";
export { Chip, type ChipProps } from "./Chip";
export { EmptyState, type EmptyStateProps, type EmptyStateVariant } from "./EmptyState";
export { ExerciseThumb, type ExerciseThumbProps, type ExerciseThumbShape } from "./ExerciseThumb";
export { Pill, type PillProps, type PillVariant } from "./Pill";
export { PressableScale, type PressableScaleProps } from "./PressableScale";
export { ReorderControls, type ReorderControlsProps } from "./ReorderControls";
export { ResumeWorkoutBubble } from "./ResumeWorkoutBubble";
export { Screen, ScreenScrollView, type ScreenProps, type ScreenScrollViewProps } from "./Screen";
export { ScreenHeader, type ScreenHeaderProps } from "./ScreenHeader";
export { SearchBar, type SearchBarProps } from "./SearchBar";
export { SectionLabel, type SectionLabelProps, type SectionLabelTone } from "./SectionLabel";
export { Skeleton, type SkeletonProps } from "./Skeleton";
export { SkeletonCard, type SkeletonCardProps } from "./SkeletonCard";
export { SwipeableRow, type SwipeableRowProps, type SwipeableRowTone } from "./SwipeableRow";
export type { SymbolName } from "./types";
