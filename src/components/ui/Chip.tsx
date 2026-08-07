import { Text } from "react-native";
import { PressableScale } from "./PressableScale";

/**
 * Chip de selección única (categorías, filtros). Estaba duplicado palabra por
 * palabra entre `exercises/library.tsx` y `templates/create.tsx`.
 */
export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  className?: string;
}

export function Chip({ label, selected = false, onPress, className }: ChipProps) {
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={[
        "px-4 py-2 rounded-full border",
        selected ? "bg-brand-500 border-brand-500" : "bg-ink-900 border-ink-800",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Text className={`text-xs font-bold ${selected ? "text-ink-950" : "text-neutral-400"}`}>
        {label}
      </Text>
    </PressableScale>
  );
}
