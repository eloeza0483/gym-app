import { Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useAccentTheme } from "@/theme/ThemeContext";
import { Button } from "./Button";
import type { SymbolName } from "./types";

/**
 * Estado vacío. Unifica las **5 implementaciones distintas** que había, y
 * cubre el caso que directamente faltaba: la búsqueda sin resultados de
 * `exercises/library.tsx`, que hoy deja la pantalla en blanco.
 *
 * Dos variantes:
 * - `dashed` (default): bloque con borde punteado, dentro del flujo de la
 *   pantalla. Para "esta lista está vacía, agrega algo".
 * - `centered`: ocupa el alto disponible y se centra. Para cuando el vacío
 *   *es* la pantalla entera.
 */
export type EmptyStateVariant = "dashed" | "centered";

export interface EmptyStateProps {
  icon?: SymbolName;
  title: string;
  description?: string;
  /** CTA opcional. Se pinta con el botón primario del sistema. */
  action?: { label: string; onPress: () => void; icon?: SymbolName };
  variant?: EmptyStateVariant;
  className?: string;
}

export function EmptyState({
  icon = "tray",
  title,
  description,
  action,
  variant = "dashed",
  className,
}: EmptyStateProps) {
  const accent = useAccentTheme();
  const isCentered = variant === "centered";

  return (
    <View
      className={[
        "items-center",
        isCentered
          ? "flex-1 justify-center px-8 pb-12"
          : "bg-ink-900/50 border border-dashed border-ink-800 rounded-2xl p-8",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {isCentered ? (
        // En la variante de pantalla completa el ícono va dentro de un disco:
        // suelto a ese tamaño se ve perdido en el centro del vacío.
        <View className="w-20 h-20 bg-ink-900 border border-ink-800 rounded-full justify-center items-center mb-4">
          <SymbolView name={icon} tintColor={accent.brand} size={32} />
        </View>
      ) : (
        <SymbolView name={icon} tintColor={accent.brand} size={40} />
      )}

      <Text
        className={`text-white font-bold text-center ${
          isCentered ? "text-xl" : "text-sm mt-3"
        }`}
      >
        {title}
      </Text>

      {description ? (
        <Text
          className={`text-neutral-500 text-xs text-center font-normal mt-2 ${
            isCentered ? "" : "max-w-[260px]"
          }`}
        >
          {description}
        </Text>
      ) : null}

      {action ? (
        <Button
          label={action.label}
          icon={action.icon}
          onPress={action.onPress}
          size="md"
          fullWidth={false}
          className="mt-6"
        />
      ) : null}
    </View>
  );
}
