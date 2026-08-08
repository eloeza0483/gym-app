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
import { useAccentTheme } from "@/theme/ThemeContext";
import { PressableScale } from "./PressableScale";
import type { SymbolName } from "./types";

export type SwipeableRowTone = "danger" | "warning" | "brand" | "neutral";

const TONE_BG: Record<SwipeableRowTone, string> = {
  danger: "bg-red-500",
  warning: "bg-amber-500",
  brand: "bg-brand-500",
  neutral: "bg-ink-700",
};

/**
 * `text: "text-white"` funciona para todos salvo `brand` — su fondo depende
 * del acento elegido por el usuario, así que `icon`/`text` de ese tono se
 * resuelven en el componente (`useAccentTheme`), no acá.
 */
const TONE_ON: Record<Exclude<SwipeableRowTone, "brand">, { text: string; icon: string }> = {
  danger: { text: "text-white", icon: colors.textPrimary },
  warning: { text: "text-white", icon: colors.textPrimary },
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
  const accent = useAccentTheme();
  const iconColor = tone === "brand" ? accent.onBrand : TONE_ON[tone].icon;
  // Mismo caso que `Button`: el texto de tono `brand` no puede ser una clase
  // fija ("text-ink-950") porque depende de qué tan clara sea la base elegida.
  const textClassName = tone === "brand" ? "" : TONE_ON[tone].text;
  const textColor = tone === "brand" ? accent.onBrand : undefined;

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
        <SymbolView name={icon} tintColor={iconColor} size={18} />
        <Text
          className={`text-[10px] font-black uppercase ${textClassName}`}
          style={textColor ? { color: textColor } : undefined}
        >
          {label}
        </Text>
      </Animated.View>
    </PressableScale>
  );
}
