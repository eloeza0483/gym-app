/**
 * Fuente única de los colores del sistema de diseño, en formato hex.
 *
 * NativeWind resuelve los `className`; este archivo cubre todo lo que NativeWind
 * NO puede estilar y necesita un color literal como prop:
 *   - `tintColor` de `SymbolView` (expo-symbols)
 *   - `placeholderTextColor` de `TextInput`
 *   - `trackColor` / `thumbColor` / `ios_backgroundColor` de `Switch`
 *   - colores de `NativeTabs` (expo-router/unstable-native-tabs)
 *   - `interpolateColor` de Reanimated
 *   - estilos de `StyleSheet.create` (ej. `InputAccessoryView`, que no acepta className)
 *
 * ⚠️ Estas escalas son el espejo exacto de `tailwind.config.js` (brand/ink) y de la
 * escala `neutral` por defecto de Tailwind. Si cambias una, cambia la otra.
 */

import type { TrackingType } from "@/interfaces/workout";

/** Marca. Base `brand-500` = #27C8F5 (cian). Espejo de tailwind.config.js. */
export const brand = {
  50: "#E6FAFF",
  100: "#C7F4FE",
  200: "#96E9FD",
  300: "#5FDBFB",
  400: "#3CD1F8",
  500: "#27C8F5",
  600: "#12A8D6",
  700: "#0E86AF",
  800: "#0C6989",
  900: "#0B5570",
  950: "#073547",
} as const;

/** Superficies y bordes. Negros puros. Espejo de tailwind.config.js. */
export const ink = {
  700: "#1F1F1F",
  800: "#141414",
  900: "#0A0A0A",
  950: "#000000",
} as const;

/**
 * Grises de TIPOGRAFÍA e iconografía. Espejo de la escala `neutral` de Tailwind.
 * Convención del proyecto: `ink-*` para superficies/bordes, `neutral-*` para texto.
 */
export const neutral = {
  300: "#D4D4D4",
  400: "#A3A3A3",
  500: "#737373",
  600: "#525252",
  700: "#404040",
  800: "#262626",
} as const;

/** Colores de estado. Espejo de `red-500` / `amber-500` / `purple-500` de Tailwind. */
export const status = {
  danger: "#EF4444",
  warning: "#F59E0B",
  accent: "#A855F7",
} as const;

export const white = "#FFFFFF" as const;

/**
 * Alias semánticos. Prefiere estos sobre las escalas crudas: dicen el ROL del color,
 * no su valor, así que un rebrand futuro se hace acá y no en 80 llamadas a SymbolView.
 */
export const colors = {
  // Marca
  brand: brand[500],
  brandMuted: brand[400],
  /** Texto/ícono ENCIMA de una superficie de marca (botón cian) — negro, no blanco. */
  onBrand: ink[950],

  // Superficies
  background: ink[950],
  surface: ink[900],
  surfaceElevated: ink[800],
  border: ink[800],
  borderStrong: ink[700],
  /** Divisor sobre una superficie ya elevada (ink-800): necesita ser más claro que ella. */
  borderOnElevated: neutral[800],

  // Texto
  textPrimary: white,
  textSecondary: neutral[400],
  textMuted: neutral[500],
  textPlaceholder: neutral[500],
  /** Placeholder de celdas numéricas chicas (tabla de series), más apagado. */
  textPlaceholderDim: neutral[600],
  textDisabled: neutral[600],

  // Iconografía
  icon: neutral[400],
  iconMuted: neutral[500],
  iconSubtle: neutral[600],
  iconDisabled: neutral[700],
  /** Para controles deshabilitados que deben casi desaparecer contra la superficie. */
  iconOff: neutral[800],

  // Estado
  danger: status.danger,
  warning: status.warning,
  accent: status.accent,
} as const;

/** Color por tipo de serie (Normal / Calentamiento / Drop / Al Fallo). */
export const setTypeColors = {
  normal: colors.textSecondary,
  warmup: status.warning,
  drop: status.accent,
  failure: status.danger,
} as const;

/** Color por tipo de tracking (Peso×Reps / Duración / Peso Corporal-Asistido / Distancia). */
export const trackingTypeColors: Record<TrackingType, string> = {
  weight_reps: colors.brand,
  duration: status.accent,
  distance: status.warning,
  bodyweight_assisted: colors.textSecondary,
} as const;
