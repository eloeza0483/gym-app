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
 *
 * El `+40` original solo cubría el offset de `ResumeWorkoutBubble` sobre la
 * tab bar (`insets.bottom + TAB_BAR_CLEARANCE`), no la altura de la burbuja
 * misma (icono 48px + `py-4` ≈ 80px de alto) ni `insets.bottom` (hasta ~34px
 * en dispositivos con home indicator, que la burbuja sí suma pero este
 * padding no). Con una rutina larga (más ejercicios) y el heatmap de
 * `home.tsx` empujando el contenido más abajo, el resto llegaba a quedar
 * tapado por la burbuja incluso haciendo scroll hasta el fondo — reportado
 * por Ernesto en dispositivo físico (2026-08-08). El nuevo margen cubre
 * altura de burbuja + peor caso de `insets.bottom` + colchón.
 */
export const SCROLL_BOTTOM_INSET = TAB_BAR_CLEARANCE + 120;
