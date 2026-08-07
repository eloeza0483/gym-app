import { useEffect } from "react";
import type { DimensionValue } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { ink } from "@/theme/tokens";

const PULSE_DURATION = 900;
const MIN_OPACITY = 0.35;

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  /** Radio en px. Default: 8 (equivalente a `rounded-lg`). */
  radius?: number;
  className?: string;
}

/**
 * Bloque de carga con pulso. Base del Paso 16.
 *
 * Es un pulso de opacidad, no un gradiente barriendo: no necesita
 * `expo-linear-gradient` (dependencia que el proyecto no tiene) y sobre negro
 * puro un shimmer con gradiente casi no se distingue.
 *
 * Ojo con el uso: la lectura de MMKV es **síncrona**, así que casi ninguna
 * pantalla tiene un estado de carga real. Esto sirve para el primer frame
 * (donde hoy se ve un parpadeo del empty state) y para cuando exista backend.
 *
 * Se dimensiona por props numéricas y no por `className` a propósito: el
 * tamaño de un skeleton depende del contenido que reemplaza, no de la escala
 * de Tailwind.
 */
export function Skeleton({
  width = "100%",
  height = 16,
  radius = 8,
  className,
}: SkeletonProps) {
  const opacity = useSharedValue(MIN_OPACITY);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, { duration: PULSE_DURATION, easing: Easing.inOut(Easing.quad) }),
      -1, // infinito
      true // ida y vuelta
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityRole="progressbar"
      className={className}
      style={[
        { width, height, borderRadius: radius, backgroundColor: ink[800] },
        animatedStyle,
      ]}
    />
  );
}
