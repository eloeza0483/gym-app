import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { PressableScale } from "./PressableScale";

/**
 * Cabecera de pantalla, en las dos formas que usa la app.
 *
 * - `tab`: pantalla raíz de una pestaña. Título grande + subtítulo + acción
 *   opcional a la derecha. Antes había tres versiones incompatibles entre sí.
 * - `stacked`: pantalla pusheada sobre el Stack (que no tiene header nativo).
 *   Es el bloque "Cancelar / título / Guardar" que estaba **copiado 7 veces**.
 */

interface HeaderAction {
  label: string;
  onPress: () => void;
  /** Apaga el botón sin quitarlo, para no mover el layout. */
  disabled?: boolean;
}

interface TabHeaderProps {
  variant?: "tab";
  title: string;
  subtitle?: string;
  /** Control libre a la derecha (botón de lupa, "+", etc.). */
  right?: ReactNode;
  className?: string;
}

interface StackedHeaderProps {
  variant: "stacked";
  title: string;
  /** Acción izquierda. Default: nada (deja el hueco para centrar el título). */
  left?: HeaderAction;
  /** Acción derecha, destacada en cian ("Guardar", "Listo"). */
  right?: HeaderAction;
  className?: string;
}

export type ScreenHeaderProps = TabHeaderProps | StackedHeaderProps;

export function ScreenHeader(props: ScreenHeaderProps) {
  if (props.variant === "stacked") {
    const { title, left, right, className } = props;
    return (
      <View
        className={`flex-row justify-between items-center px-6 py-4 border-b border-ink-900 ${
          className ?? ""
        }`}
      >
        {/* Los tres slots son `flex-1` con el título centrado: así el título
            queda a la mitad real de la pantalla aunque las etiquetas laterales
            midan distinto ("Cancelar" vs "Guardar"). */}
        <View className="flex-1 items-start">
          {left ? (
            <PressableScale
              onPress={left.onPress}
              disabled={left.disabled}
              accessibilityRole="button"
              className={left.disabled ? "opacity-40" : ""}
            >
              <Text className="text-neutral-400 text-sm font-semibold">
                {left.label}
              </Text>
            </PressableScale>
          ) : null}
        </View>

        <Text
          className="text-base font-black text-white flex-shrink"
          numberOfLines={1}
        >
          {title}
        </Text>

        <View className="flex-1 items-end">
          {right ? (
            <PressableScale
              onPress={right.onPress}
              disabled={right.disabled}
              accessibilityRole="button"
              haptic="light"
              className={right.disabled ? "opacity-40" : ""}
            >
              <Text className="text-brand-500 text-sm font-bold">
                {right.label}
              </Text>
            </PressableScale>
          ) : null}
        </View>
      </View>
    );
  }

  const { title, subtitle, right, className } = props;
  return (
    <View
      className={`flex-row justify-between items-center mb-6 ${className ?? ""}`}
    >
      <View className="flex-1 pr-3">
        <Text className="text-3xl font-black text-white">{title}</Text>
        {subtitle ? (
          <Text className="text-neutral-400 text-xs mt-1 font-normal">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
