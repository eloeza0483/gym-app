import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import { vars } from "nativewind";
import {
  DEFAULT_THEME_PRESET,
  THEME_PRESETS,
  themeScaleToVars,
  type ThemePresetId,
} from "./themePresets";

interface AccentThemeValue {
  presetId: ThemePresetId;
  setPresetId: (id: ThemePresetId) => void;
  /** Equivalentes reactivos de `colors.brand`/`brandMuted`/`onBrand` de tokens.ts. */
  brand: string;
  brandMuted: string;
  onBrand: string;
}

const AccentThemeContext = createContext<AccentThemeValue | null>(null);

/**
 * Envuelve un subárbol (hoy: `(student)` y `(coach)` por separado, cada uno
 * con su propia preferencia) y reescribe las CSS vars `--color-brand-*` que
 * `tailwind.config.js` referencia — así las clases `bg-brand-500`/
 * `text-brand-400`/etc. que YA existen en toda la app resuelven al color
 * elegido sin tocar un solo `className`. Lo que SÍ hay que migrar a mano es
 * el puñado de sitios que leían `colors.brand` como string literal (SymbolView
 * `tintColor`, `Switch`, `interpolateColor`) — esos usan `useAccentTheme()`.
 */
export function AccentThemeProvider({
  initialPresetId,
  onChange,
  children,
}: {
  initialPresetId: ThemePresetId;
  onChange: (id: ThemePresetId) => void;
  children: ReactNode;
}) {
  const [presetId, setPresetIdState] = useState<ThemePresetId>(initialPresetId);
  const preset = THEME_PRESETS[presetId] ?? THEME_PRESETS[DEFAULT_THEME_PRESET];

  const setPresetId = (id: ThemePresetId) => {
    setPresetIdState(id);
    onChange(id);
  };

  const value = useMemo<AccentThemeValue>(
    () => ({
      presetId,
      setPresetId,
      brand: preset.scale[500],
      brandMuted: preset.scale[400],
      onBrand: preset.onBrand,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [presetId]
  );

  return (
    <AccentThemeContext.Provider value={value}>
      <View style={vars(themeScaleToVars(preset.scale))} className="flex-1">
        {children}
      </View>
    </AccentThemeContext.Provider>
  );
}

/**
 * Fuera de un `AccentThemeProvider` (ej. `index.tsx`, la bienvenida sin
 * sesión, o `animated-icon.tsx` en el splash) cae al preset cian por
 * defecto — no hay preferencia de usuario que aplicar todavía ahí.
 */
export function useAccentTheme(): AccentThemeValue {
  const ctx = useContext(AccentThemeContext);
  if (ctx) return ctx;

  const fallback = THEME_PRESETS[DEFAULT_THEME_PRESET];
  return {
    presetId: DEFAULT_THEME_PRESET,
    setPresetId: () => {},
    brand: fallback.scale[500],
    brandMuted: fallback.scale[400],
    onBrand: fallback.onBrand,
  };
}
