import type { ReactNode } from "react";
import { View } from "react-native";
import { PressableScale, type PressableScaleProps } from "./PressableScale";

export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardRadius = "md" | "lg" | "xl";
export type CardVariant = "solid" | "dashed" | "flat";

/**
 * La tarjeta `bg-ink-900 border border-ink-800` estaba escrita **19 veces**,
 * con 4 radios y 6 paddings distintos. Acá quedan tres de cada uno, elegidos
 * de los que más se repetían:
 *
 * - `sm` (p-4): filas de lista y bloques de formulario.
 * - `md` (p-5): tarjeta estándar (alumno, plantilla).
 * - `lg` (p-6): tarjeta destacada de pantalla (rutina de hoy).
 */
const PADDING: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

const RADIUS: Record<CardRadius, string> = {
  md: "rounded-xl",
  lg: "rounded-2xl",
  xl: "rounded-3xl",
};

const VARIANT: Record<CardVariant, string> = {
  solid: "bg-ink-900 border border-ink-800",
  /** Contenedor de un vacío o de un hueco a llenar (ver también `EmptyState`). */
  dashed: "bg-ink-900/50 border border-dashed border-ink-800",
  /** Sin borde: bloques anidados dentro de otra tarjeta. */
  flat: "bg-ink-900",
};

export interface CardProps {
  children: ReactNode;
  padding?: CardPadding;
  radius?: CardRadius;
  variant?: CardVariant;
  /** Márgenes y layout externo. No lo uses para repadear la tarjeta. */
  className?: string;
  /** Si se pasa, la tarjeta se vuelve tocable con animación de escala. */
  onPress?: PressableScaleProps["onPress"];
  haptic?: PressableScaleProps["haptic"];
}

export function Card({
  children,
  padding = "md",
  radius = "lg",
  variant = "solid",
  className,
  onPress,
  haptic,
}: CardProps) {
  const classes = [PADDING[padding], RADIUS[radius], VARIANT[variant], className ?? ""]
    .filter(Boolean)
    .join(" ");

  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        haptic={haptic}
        accessibilityRole="button"
        // Las tarjetas son anchas: encogerlas al 0.96 se ve exagerado.
        activeScale={0.98}
        className={classes}
      >
        {children}
      </PressableScale>
    );
  }

  return <View className={classes}>{children}</View>;
}
