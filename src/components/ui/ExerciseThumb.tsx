import { View } from "react-native";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useAccentTheme } from "@/theme/ThemeContext";

export type ExerciseThumbShape = "rounded" | "circle";

export interface ExerciseThumbProps {
  /** `image_url ?? gif_url` del ejercicio. Sin ella se pinta el placeholder. */
  uri?: string;
  /** Lado en px. Es un número, no una clase: ver la nota de abajo. */
  size?: number;
  shape?: ExerciseThumbShape;
  /** Color del ícono del placeholder. Default: cian de marca. */
  placeholderTint?: string;
  className?: string;
}

/**
 * Miniatura de ejercicio con placeholder.
 *
 * El bloque `expo-image` + `SymbolView` de respaldo estaba reimplementado 4
 * veces, y en todas el tamaño venía duplicado en `className` **y** en `style`
 * (`w-24 h-24` junto a `{ width: 96, height: 96 }`) — dos números que había que
 * mantener sincronizados a mano. Acá el tamaño se declara una sola vez.
 *
 * Recordatorio de `HISTORY.md`: hoy el catálogo no tiene media real, así que
 * **el placeholder es el caso normal, no un bug**.
 */
export function ExerciseThumb({
  uri,
  size = 48,
  shape = "rounded",
  placeholderTint,
  className,
}: ExerciseThumbProps) {
  const accent = useAccentTheme();
  // El radio escala con el lado para que una miniatura de 24 px no se vea con
  // el mismo redondeo absoluto que una de 112 px.
  const borderRadius = shape === "circle" ? size / 2 : Math.max(6, size * 0.2);
  const resolvedTint = placeholderTint ?? accent.brand;

  return (
    <View
      className={`bg-ink-800 items-center justify-center overflow-hidden ${
        className ?? ""
      }`}
      style={{ width: size, height: size, borderRadius }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          contentFit="cover"
        />
      ) : (
        <SymbolView
          name="figure.strengthtraining.traditional"
          tintColor={resolvedTint}
          size={Math.round(size * 0.42)}
        />
      )}
    </View>
  );
}
