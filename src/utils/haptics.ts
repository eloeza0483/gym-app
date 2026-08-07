/**
 * Feedback táctil de toda la app.
 *
 * Extraído de `(student)/workout/active.tsx`, que era el único lugar del repo
 * con haptics. Vive acá para que `PressableScale` — y por lo tanto cualquier
 * cosa tocable — pueda usarlo sin importar la pantalla de entrenamiento.
 */

import * as Haptics from "expo-haptics";

/**
 * El feedback táctil es decorativo — de vez en cuando el bridge nativo no
 * tiene el módulo listo justo tras un reload y truena una promesa sin atrapar
 * (pantalla roja). No debe romper la interacción por eso.
 *
 * La condición de carrera no es determinista: no intentes reproducirla para
 * "arreglarla de verdad", solo se traga el error.
 */
export function safeHaptic(trigger: () => Promise<void>) {
  trigger().catch(() => {});
}

/**
 * Atajos por intención, no por API de `expo-haptics`. Todos pasan por
 * `safeHaptic`, así que ninguno puede tirar la pantalla.
 */
export const haptics = {
  /** Cambio de selección: chips, tabs, navegación entre series. */
  selection: () => safeHaptic(() => Haptics.selectionAsync()),
  /** Toque ligero: acciones secundarias, deshacer. */
  light: () =>
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Toque con cuerpo: acción principal confirmada (completar serie). */
  medium: () =>
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Toque fuerte: reservado para eventos raros y contundentes. */
  heavy: () =>
    safeHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  /** Resultado positivo: entrenamiento terminado, guardado con éxito. */
  success: () =>
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    ),
  /** Advertencia: descarte, algo que el usuario debería mirar dos veces. */
  warning: () =>
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    ),
  /** Error: validación fallida. */
  error: () =>
    safeHaptic(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    ),
} as const;

export type HapticFeedback = keyof typeof haptics;
