/**
 * Tipos para src/theme/fonts.js (es .js porque lo requiere tailwind.config.js,
 * que corre fuera del pipeline de TypeScript).
 */
export declare const InterFamily: {
  readonly base: string;
  readonly semibold: string;
  readonly black: string;
};

export declare const fontUtilities: Record<
  string,
  { fontFamily: string; fontWeight: string }
>;
