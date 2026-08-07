import { colors } from "@/theme/tokens";

/**
 * Props de tema compartidas por las dos barras nativas (Coach y Alumno).
 * Antes cada `_layout.tsx` las repetía y rehardcodeaba `#27C8F5` como const local.
 *
 * La app es dark-only (todas las pantallas son `bg-ink-950`), así que la barra
 * también lo es: antes ramificaba con `useColorScheme()` y en modo claro quedaba
 * una barra blanca flotando sobre pantallas negras.
 */
export const nativeTabsTheme = {
  backgroundColor: colors.background,
  indicatorColor: colors.surfaceElevated,
  iconColor: { selected: colors.brand, default: colors.textSecondary },
  labelStyle: { selected: { color: colors.brand } },
} as const;
