import { Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { colors } from "@/theme/tokens";
import { PressableScale, type PressableScaleProps } from "./PressableScale";
import type { SymbolName } from "./types";

export type ButtonVariant = "primary" | "secondary" | "destructive" | "ghost";
export type ButtonSize = "sm" | "md";

/**
 * Geometría canónica. Antes del Paso 14 convivían tres:
 * `py-4 rounded-2xl`, `py-3.5 rounded-2xl` y `py-2.5 rounded-xl`.
 * Se conservan dos — la grande (CTA de pantalla) y la chica (acción de tarjeta) —
 * y la intermedia se colapsó en `md`.
 */
const SIZE_STYLES: Record<
  ButtonSize,
  { container: string; label: string; icon: number; gap: string }
> = {
  md: {
    container: "py-4 px-5 rounded-2xl",
    label: "text-sm font-black uppercase tracking-wider",
    icon: 16,
    gap: "gap-2",
  },
  sm: {
    container: "py-2.5 px-4 rounded-xl",
    label: "text-xs font-black uppercase tracking-wider",
    icon: 13,
    gap: "gap-1.5",
  },
};

const VARIANT_STYLES: Record<
  ButtonVariant,
  { container: string; label: string; iconColor: string }
> = {
  /** CTA. Conserva el glow cian que ya tenía el botón de "Comenzar Entrenamiento". */
  primary: {
    container: "bg-brand-500 shadow-lg shadow-brand-500/20",
    label: "text-ink-950",
    iconColor: colors.onBrand,
  },
  /** Acción de apoyo sobre una tarjeta (`ink-900`): se despega sin competir con el CTA. */
  secondary: {
    container: "bg-ink-800/80 border border-ink-700/50",
    label: "text-neutral-300",
    iconColor: colors.icon,
  },
  /** Destructivo intencionalmente contenido: rojo como tinta, no como relleno. */
  destructive: {
    container: "bg-red-500/10 border border-red-500/30",
    label: "text-red-500",
    iconColor: colors.danger,
  },
  /** Sin superficie: acciones de header y enlaces ("Cambiar Foto", "Cerrar"). */
  ghost: {
    container: "bg-transparent",
    label: "text-brand-400",
    iconColor: colors.brand,
  },
};

export interface ButtonProps
  extends Omit<PressableScaleProps, "children" | "haptic"> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** SF Symbol a la izquierda del texto. */
  icon?: SymbolName;
  /** `true` estira el botón a todo el ancho disponible. */
  fullWidth?: boolean;
  /** Haptic al presionar. Los CTA usan `medium` por defecto; el resto, ninguno. */
  haptic?: PressableScaleProps["haptic"];
}

/**
 * Botón único de la app. Absorbe las tres geometrías y los cuatro tratamientos
 * de color que estaban repetidos inline en las pantallas.
 *
 * Deshabilitado: se apaga con opacidad en vez de cambiar de color, para que la
 * relación entre variantes se mantenga legible.
 */
export function Button({
  label,
  variant = "primary",
  size = "md",
  icon,
  fullWidth = true,
  disabled = false,
  className,
  haptic,
  ...rest
}: ButtonProps) {
  const sizeStyle = SIZE_STYLES[size];
  const variantStyle = VARIANT_STYLES[variant];

  return (
    <PressableScale
      accessibilityRole="button"
      // `disabled` viene de PressableProps como `boolean | null | undefined`.
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      haptic={haptic ?? (variant === "primary" ? "medium" : false)}
      className={[
        "flex-row justify-center items-center",
        sizeStyle.container,
        sizeStyle.gap,
        variantStyle.container,
        fullWidth ? "self-stretch" : "self-start",
        disabled ? "opacity-40" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {icon ? (
        // El wrapper evita que SymbolView se estire dentro del flex-row: el
        // componente nativo no siempre respeta su tamaño intrínseco.
        <View style={{ width: sizeStyle.icon, height: sizeStyle.icon }}>
          <SymbolView
            name={icon}
            tintColor={variantStyle.iconColor}
            size={sizeStyle.icon}
          />
        </View>
      ) : null}
      <Text className={`${sizeStyle.label} ${variantStyle.label}`}>{label}</Text>
    </PressableScale>
  );
}
