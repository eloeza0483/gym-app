/**
 * Presets de color de acento, elegibles por cada usuario (alumno y coach,
 * cada uno con su propia preferencia — no relacionadas entre sí).
 *
 * Cada preset define la misma escala 50-950 que `brand` en `tokens.ts`/
 * `tailwind.config.js`, para que sustituya esa escala 1:1 vía CSS vars
 * (ver `ThemeContext.tsx`). Los valores de los tonos 400-900 de cada color
 * (salvo `cyan`, que es la escala de marca original) son la paleta por
 * defecto de Tailwind — mismo criterio que ya usa `status.danger/warning`
 * en `tokens.ts` (reusar tonos ya probados en vez de inventar una escala).
 */

export type ThemePresetId =
  | "cyan"
  | "red"
  | "orange"
  | "emerald"
  | "blue"
  | "purple"
  | "pink";

export interface ThemeScale {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
}

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  scale: ThemeScale;
  /**
   * Texto/ícono ENCIMA de una superficie en `scale[500]`. Cian es la única
   * base clara del set (pide texto negro); el resto son tonos saturados/
   * oscuros y piden texto blanco — mismo criterio que `SwipeableRow.TONE_ON`.
   */
  onBrand: string;
}

export const DEFAULT_THEME_PRESET: ThemePresetId = "cyan";

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  cyan: {
    id: "cyan",
    label: "Cian",
    scale: {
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
    },
    onBrand: "#000000",
  },
  red: {
    id: "red",
    label: "Rojo",
    scale: {
      50: "#FEF2F2",
      100: "#FEE2E2",
      200: "#FECACA",
      300: "#FCA5A5",
      400: "#F87171",
      500: "#EF4444",
      600: "#DC2626",
      700: "#B91C1C",
      800: "#991B1B",
      900: "#7F1D1D",
      950: "#450A0A",
    },
    onBrand: "#FFFFFF",
  },
  orange: {
    id: "orange",
    label: "Naranja",
    scale: {
      50: "#FFF7ED",
      100: "#FFEDD5",
      200: "#FED7AA",
      300: "#FDBA74",
      400: "#FB923C",
      500: "#F97316",
      600: "#EA580C",
      700: "#C2410C",
      800: "#9A3412",
      900: "#7C2D12",
      950: "#431407",
    },
    onBrand: "#FFFFFF",
  },
  emerald: {
    id: "emerald",
    label: "Verde",
    scale: {
      50: "#ECFDF5",
      100: "#D1FAE5",
      200: "#A7F3D0",
      300: "#6EE7B7",
      400: "#34D399",
      500: "#10B981",
      600: "#059669",
      700: "#047857",
      800: "#065F46",
      900: "#064E3B",
      950: "#022C22",
    },
    onBrand: "#FFFFFF",
  },
  blue: {
    id: "blue",
    label: "Azul",
    scale: {
      50: "#EFF6FF",
      100: "#DBEAFE",
      200: "#BFDBFE",
      300: "#93C5FD",
      400: "#60A5FA",
      500: "#3B82F6",
      600: "#2563EB",
      700: "#1D4ED8",
      800: "#1E40AF",
      900: "#1E3A8A",
      950: "#172554",
    },
    onBrand: "#FFFFFF",
  },
  purple: {
    id: "purple",
    label: "Morado",
    scale: {
      50: "#F5F3FF",
      100: "#EDE9FE",
      200: "#DDD6FE",
      300: "#C4B5FD",
      400: "#A78BFA",
      500: "#8B5CF6",
      600: "#7C3AED",
      700: "#6D28D9",
      800: "#5B21B6",
      900: "#4C1D95",
      950: "#2E1065",
    },
    onBrand: "#FFFFFF",
  },
  pink: {
    id: "pink",
    label: "Rosa",
    scale: {
      50: "#FFF1F2",
      100: "#FFE4E6",
      200: "#FECDD3",
      300: "#FDA4AF",
      400: "#FB7185",
      500: "#F43F5E",
      600: "#E11D48",
      700: "#BE123C",
      800: "#9F1239",
      900: "#881337",
      950: "#4C0519",
    },
    onBrand: "#FFFFFF",
  },
};

export const THEME_PRESET_LIST: ThemePreset[] = [
  THEME_PRESETS.cyan,
  THEME_PRESETS.red,
  THEME_PRESETS.orange,
  THEME_PRESETS.emerald,
  THEME_PRESETS.blue,
  THEME_PRESETS.purple,
  THEME_PRESETS.pink,
];

export function isThemePresetId(value: string | undefined): value is ThemePresetId {
  return !!value && value in THEME_PRESETS;
}

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

const THEME_SCALE_STEPS = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
] as const;

/** Vars CSS (`--color-brand-*`) que `tailwind.config.js` espera — ver ThemeContext.tsx. */
export function themeScaleToVars(scale: ThemeScale): Record<string, string> {
  const result: Record<string, string> = {};
  for (const step of THEME_SCALE_STEPS) {
    result[`--color-brand-${step}`] = hexToRgbTriplet(scale[step]);
  }
  return result;
}
