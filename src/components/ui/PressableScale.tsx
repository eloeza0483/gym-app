import { forwardRef } from "react";
import { Pressable, type PressableProps, type View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { cssInterop } from "nativewind";
import { haptics, type HapticFeedback } from "@/utils/haptics";

/**
 * `Animated.createAnimatedComponent` devuelve un componente que NativeWind no
 * conoce, así que hay que registrarlo a mano: sin este `cssInterop`, el
 * `className` llegaría como string crudo y no se aplicaría ningún estilo.
 */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
cssInterop(AnimatedPressable, { className: "style" });

/** Escala destino al presionar. Bajarla más se siente "gomoso" en tarjetas grandes. */
const DEFAULT_ACTIVE_SCALE = 0.96;
const PRESS_IN_DURATION = 90;
const PRESS_OUT_DURATION = 160;

export interface PressableScaleProps extends Omit<PressableProps, "style"> {
  className?: string;
  /**
   * Escala al presionar. `1` desactiva la animación — útil en filas de lista
   * muy anchas, donde encoger el bloque entero se ve mal.
   */
  activeScale?: number;
  /**
   * Haptic disparado en `onPressIn` (no en `onPress`): se siente inmediato y
   * sobrevive aunque el usuario arrastre el dedo fuera y cancele el toque.
   * `false` (default) no dispara nada.
   */
  haptic?: HapticFeedback | false;
}

/**
 * Base de todo lo tocable de la app: animación de escala al presionar +
 * haptic opcional, en un solo lugar.
 *
 * Reemplaza al par `TouchableOpacity` + `activeOpacity` que hoy está repetido
 * en todas las pantallas. La diferencia no es cosmética: el "juice" que hoy
 * solo tiene `workout/active.tsx` se aplica desde acá a toda la app.
 *
 * Nota sobre `className`: NativeWind resuelve conflictos por orden en la hoja
 * de estilos, no por orden en el atributo. Si le pasas `p-8` a un primitivo
 * cuya base es `p-4`, cuál gana depende de Tailwind, no de vos. Usa
 * `className` para layout externo (márgenes, `flex-1`, `self-*`) y las props
 * de variante para lo demás.
 */
export const PressableScale = forwardRef<View, PressableScaleProps>(
  function PressableScale(
    {
      className,
      activeScale = DEFAULT_ACTIVE_SCALE,
      haptic = false,
      disabled,
      onPressIn,
      onPressOut,
      ...rest
    },
    ref
  ) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    return (
      <AnimatedPressable
        ref={ref}
        className={className}
        disabled={disabled}
        style={animatedStyle}
        onPressIn={(event) => {
          if (!disabled) {
            scale.value = withTiming(activeScale, {
              duration: PRESS_IN_DURATION,
              easing: Easing.out(Easing.quad),
            });
            if (haptic) haptics[haptic]();
          }
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          scale.value = withTiming(1, {
            duration: PRESS_OUT_DURATION,
            easing: Easing.out(Easing.cubic),
          });
          onPressOut?.(event);
        }}
        {...rest}
      />
    );
  }
);
