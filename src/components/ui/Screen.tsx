import type { ReactNode } from "react";
import { ScrollView, type ScrollViewProps, View } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { SCROLL_BOTTOM_INSET } from "@/theme/layout";

/**
 * Bordes seguros por defecto. `bottom` queda fuera a propósito: en las
 * pantallas con tabs la barra nativa ya ocupa esa zona, y respetarla dos veces
 * deja un hueco. Las pantallas full-screen sin tabs (`workout/active`) sí
 * necesitan pasar `edges={["top", "bottom", "left", "right"]}` — sin `bottom`
 * el pie choca con la barra de gestos de iOS.
 */
const DEFAULT_EDGES: Edge[] = ["top", "left", "right"];

export interface ScreenProps {
  children: ReactNode;
  edges?: Edge[];
  /** Clases para el `SafeAreaView` interno (padding horizontal, etc.). */
  className?: string;
}

/**
 * Contenedor raíz de una pantalla: fondo negro + área segura.
 *
 * Reemplaza el par `View bg-ink-950` + `SafeAreaView` copiado en las 15
 * pantallas — donde además `progress.tsx` se había quedado sin pasar `edges`.
 */
export function Screen({ children, edges = DEFAULT_EDGES, className }: ScreenProps) {
  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className={`flex-1 ${className ?? ""}`} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}

export interface ScreenScrollViewProps extends ScrollViewProps {
  /**
   * `true` (default) reserva abajo el espacio de la barra nativa de tabs y de
   * la burbuja flotante de "Continuar Entrenamiento", que si no tapa el último
   * elemento de la lista. Ponlo en `false` en pantallas pusheadas sobre el
   * Stack, donde no hay ni barra ni burbuja.
   */
  withinTabs?: boolean;
}

/**
 * `ScrollView` con el inset inferior ya resuelto. Existe para que ninguna
 * pantalla vuelva a escribir a mano un `paddingBottom` mágico.
 */
export function ScreenScrollView({
  withinTabs = true,
  contentContainerStyle,
  ...rest
}: ScreenScrollViewProps) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        { paddingBottom: withinTabs ? SCROLL_BOTTOM_INSET : 40 },
        contentContainerStyle,
      ]}
      {...rest}
    />
  );
}
