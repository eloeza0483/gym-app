import { Text, View } from "react-native";

export type PillVariant = "brand" | "neutral" | "warning" | "danger";

/**
 * Etiqueta de estado. Todas siguen el mismo tratamiento —relleno al 10 %,
 * borde al 20 %, texto al color pleno— para que se lean como una familia.
 *
 * Absorbe `getStatusPillClasses` de `(coach)/(tabs)/students.tsx`, que era la
 * única abstracción de UI del repo y estaba atrapada dentro de esa pantalla.
 */
const VARIANT: Record<PillVariant, { container: string; text: string }> = {
  brand: {
    container: "bg-brand-500/10 border-brand-500/20",
    text: "text-brand-500",
  },
  neutral: {
    container: "bg-ink-800/80 border-ink-700/50",
    text: "text-neutral-400",
  },
  warning: {
    container: "bg-amber-500/10 border-amber-500/20",
    text: "text-amber-500",
  },
  danger: {
    container: "bg-red-500/10 border-red-500/20",
    text: "text-red-500",
  },
};

export interface PillProps {
  label: string;
  variant?: PillVariant;
  className?: string;
}

export function Pill({ label, variant = "brand", className }: PillProps) {
  const style = VARIANT[variant];
  return (
    <View
      className={`border px-2.5 py-1 rounded-full ${style.container} ${
        className ?? ""
      }`}
    >
      <Text className={`text-[10px] font-semibold uppercase ${style.text}`}>
        {label}
      </Text>
    </View>
  );
}
