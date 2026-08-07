/**
 * Familias tipográficas de Inter, tal como quedan REGISTRADAS en cada plataforma.
 *
 * ⚠️ Los TTF estáticos de Inter NO comparten una sola familia interna. Verificado
 * leyendo la tabla `name` de cada archivo:
 *
 *   Inter_400Regular.ttf   → Family "Inter",           Subfamily "Regular"
 *   Inter_700Bold.ttf      → Family "Inter",           Subfamily "Bold"
 *   Inter_600SemiBold.ttf  → Family "Inter SemiBold",  Subfamily "Regular"
 *   Inter_900Black.ttf     → Family "Inter Black",     Subfamily "Regular"
 *
 * Es el esquema clásico de 4-estilos-por-familia de Windows. Consecuencia: pedir
 * `fontFamily: "Inter"` + `fontWeight: "900"` NO da Black, cae a Bold en silencio
 * (que es justo el peso de todos los títulos de la app).
 *
 * En iOS la familia sale del archivo, así que estos nombres son los que hay.
 * En Android la familia la define `android.fontDefinitions` en app.json, y ahí
 * se replicaron ESTOS MISMOS nombres a propósito, para que un solo set de clases
 * de Tailwind funcione igual en las dos plataformas.
 *
 * Este archivo es .js (no .ts) porque lo consume `tailwind.config.js`, que es
 * CommonJS y corre fuera del pipeline de TypeScript.
 */

const InterFamily = {
  /** Regular (400) y Bold (700) viven en la misma familia, separados por peso. */
  base: "Inter",
  semibold: "Inter SemiBold",
  black: "Inter Black",
};

/**
 * Escala tipográfica del proyecto: 4 pesos, no 6.
 *
 * `font-medium` colapsa a regular y `font-extrabold` a bold — eran 3 y 6 usos
 * respectivamente, y no aportaban un escalón real de jerarquía frente a los
 * pesos vecinos. Menos assets embebidos y una escala más deliberada.
 */
const fontUtilities = {
  ".font-normal": { fontFamily: InterFamily.base, fontWeight: "400" },
  ".font-medium": { fontFamily: InterFamily.base, fontWeight: "400" },
  ".font-semibold": { fontFamily: InterFamily.semibold, fontWeight: "400" },
  ".font-bold": { fontFamily: InterFamily.base, fontWeight: "700" },
  ".font-extrabold": { fontFamily: InterFamily.base, fontWeight: "700" },
  ".font-black": { fontFamily: InterFamily.black, fontWeight: "400" },
};

module.exports = { InterFamily, fontUtilities };
