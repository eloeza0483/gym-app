/**
 * Constantes de layout compartidas entre pantallas y overlays.
 */

/**
 * Altura aproximada de la barra nativa de tabs (Liquid Glass en iOS /
 * Material 3 en Android), medida sobre el inset seguro inferior.
 *
 * `NativeTabs` no expone su altura, así que este valor se ajustó a ojo en el
 * simulador. Lo consumen tanto `ResumeWorkoutBubble` (para despegarse de la
 * barra) como el padding inferior de las pantallas con scroll (para que el
 * último elemento de una lista no quede tapado por la burbuja).
 */
export const TAB_BAR_CLEARANCE = 78;

/**
 * Padding inferior para el `contentContainerStyle` de una pantalla con scroll
 * dentro de las tabs. Deja aire suficiente para la burbuja flotante.
 */
export const SCROLL_BOTTOM_INSET = TAB_BAR_CLEARANCE + 40;
