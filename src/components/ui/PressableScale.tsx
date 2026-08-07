import { forwardRef, type ReactNode } from "react";
import { Pressable, type PressableProps, type View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { haptics, type HapticFeedback } from "@/utils/haptics";

/** Escala destino al presionar. Bajarla más se siente "gomoso" en tarjetas grandes. */
const DEFAULT_ACTIVE_SCALE = 0.96;
const PRESS_IN_DURATION = 90;
const PRESS_OUT_DURATION = 160;

export interface PressableScaleProps
  extends Omit<PressableProps, "style" | "children"> {
  className?: string;
  /**
   * `PressableProps` acepta también una función `(state) => ReactNode`; acá no,
   * porque los hijos se montan dentro de la vista animada. El estado de presión
   * ya se comunica con la escala.
   */
  children?: ReactNode;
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
 * ⚠️ **La estructura `Pressable` fuera / `Animated.View` dentro es obligatoria,
 * no una preferencia.** La versión anterior usaba
 * `Animated.createAnimatedComponent(Pressable)` registrado con `cssInterop`, y
 * NativeWind descartaba el `className` **en silencio**: los botones y tarjetas
 * salían sin fondo, sin borde y sin `flex-row`. NativeWind 4.2.6 es anterior a
 * Reanimated 4.5 y no reconoce los componentes que salen de su
 * `createAnimatedComponent`. `Animated.View`, en cambio, sí está soportado.
 * Si alguien "simplifica" esto a un solo componente animado, se rompe otra vez
 * y sin ningún error en consola.
 *
 * Consecuencia de la estructura: el `className` va en la vista interna, así
 * que `flex-1` **no** funciona acá — usa `self-stretch` (que es lo que hace
 * `Button` con `fullWidth`) o envuelve el componente.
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
      children,
      ...rest
    },
    ref
  ) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    return (
      <Pressable
        ref={ref}
        disabled={disabled}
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
      >
        <Animated.View className={className} style={animatedStyle}>
          {children}
        </Animated.View>
      </Pressable>
    );
  }
);
