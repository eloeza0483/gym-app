import { useRef, type ReactNode } from "react";
import { Alert, Text } from "react-native";
import Swipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { SymbolView } from "expo-symbols";
import { colors } from "@/theme/tokens";
import { PressableScale } from "./PressableScale";
import type { SymbolName } from "./types";

export type SwipeableRowTone = "danger" | "warning" | "brand" | "neutral";

const TONE_BG: Record<SwipeableRowTone, string> = {
  danger: "bg-red-500",
  warning: "bg-amber-500",
  brand: "bg-brand-500",
  neutral: "bg-ink-700",
};

/** `brand-500` es cian claro — el resto de fondos son oscuros/saturados y piden texto blanco. */
const TONE_ON: Record<SwipeableRowTone, { text: string; icon: string }> = {
  danger: { text: "text-white", icon: colors.textPrimary },
  warning: { text: "text-white", icon: colors.textPrimary },
  brand: { text: "text-ink-950", icon: colors.onBrand },
  neutral: { text: "text-white", icon: colors.textPrimary },
};

export interface SwipeableRowProps {
  children: ReactNode;
  actionLabel: string;
  actionIcon: SymbolName;
  tone?: SwipeableRowTone;
  onAction: () => void;
  /** Si se pasa, `Alert.alert` confirma antes de ejecutar `onAction`. */
  confirm?: { title: string; message: string; confirmLabel: string };
}

/**
 * Fila con acción revelada al deslizar hacia la izquierda — Paso 16.
 *
 * Envuelve `react-native-gesture-handler/ReanimatedSwipeable`, **no** el
 * `Swipeable` exportado por el índice del paquete (ese es la versión clásica
 * basada en `Animated`, no en Reanimated, y no está soportada por esta app —
 * ver HISTORY.md § Patrones móviles).
 */
export function SwipeableRow({
  children,
  actionLabel,
  actionIcon,
  tone = "danger",
  onAction,
  confirm,
}: SwipeableRowProps) {
  const ref = useRef<SwipeableMethods>(null);

  const handlePress = () => {
    if (confirm) {
      Alert.alert(confirm.title, confirm.message, [
        { text: "Cancelar", style: "cancel", onPress: () => ref.current?.close() },
        {
          text: confirm.confirmLabel,
          style: "destructive",
          onPress: () => {
            ref.current?.close();
            onAction();
          },
        },
      ]);
    } else {
      ref.current?.close();
      onAction();
    }
  };

  return (
    <Swipeable
      ref={ref}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={(progress) => (
        <RightAction
          progress={progress}
          label={actionLabel}
          icon={actionIcon}
          tone={tone}
          onPress={handlePress}
        />
      )}
    >
      {children}
    </Swipeable>
  );
}

function RightAction({
  progress,
  label,
  icon,
  tone,
  onPress,
}: {
  progress: SharedValue<number>;
  label: string;
  icon: SymbolName;
  tone: SwipeableRowTone;
  onPress: () => void;
}) {
  const on = TONE_ON[tone];

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.8, 1], "clamp") }],
  }));

  return (
    <PressableScale
      onPress={onPress}
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`w-24 items-center justify-center ${TONE_BG[tone]} rounded-2xl ml-2 self-stretch`}
    >
      <Animated.View style={animatedStyle} className="items-center gap-1">
        <SymbolView name={icon} tintColor={on.icon} size={18} />
        <Text className={`text-[10px] font-black uppercase ${on.text}`}>{label}</Text>
      </Animated.View>
    </PressableScale>
  );
}
