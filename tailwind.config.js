const plugin = require("tailwindcss/plugin");
const { InterFamily, fontUtilities } = require("./src/theme/fonts");

/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  corePlugins: {
    // Se apaga el `fontWeight` de Tailwind para que las utilidades font-* las
    // defina SOLO el plugin de abajo. Si se dejara encendido, cada clase
    // quedaría declarada dos veces (la del core con el peso, la nuestra con
    // familia + peso) y el resultado dependería del orden de la cascada.
    fontWeight: false,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: [InterFamily.base],
      },
      colors: {
        // ⚠️ Espejo exacto de src/theme/tokens.ts, que es la fuente para todo lo
        // que NativeWind no puede estilar (tintColor, placeholderTextColor,
        // Switch, NativeTabs...). Si cambias una escala acá, cambia la otra.
        //
        // Cada paso referencia una CSS var (`--color-brand-*`) con el hex cian
        // original como FALLBACK — así cualquier pantalla fuera de un
        // `AccentThemeProvider` (ver src/theme/ThemeContext.tsx), como el login,
        // sigue viendo cian sin que nadie tenga que declarar esas vars ahí. El
        // provider de cada rol (alumno/coach) las reescribe con `vars()` al
        // color que esa persona eligió, y las ~130 clases `bg-brand-*`/
        // `text-brand-*` que ya existen en la app resuelven solas — no hace
        // falta migrar ningún `className`.
        brand: {
          50: "rgb(var(--color-brand-50, 230 250 255) / <alpha-value>)",
          100: "rgb(var(--color-brand-100, 199 244 254) / <alpha-value>)",
          200: "rgb(var(--color-brand-200, 150 233 253) / <alpha-value>)",
          300: "rgb(var(--color-brand-300, 95 219 251) / <alpha-value>)",
          400: "rgb(var(--color-brand-400, 60 209 248) / <alpha-value>)",
          500: "rgb(var(--color-brand-500, 39 200 245) / <alpha-value>)",
          600: "rgb(var(--color-brand-600, 18 168 214) / <alpha-value>)",
          700: "rgb(var(--color-brand-700, 14 134 175) / <alpha-value>)",
          800: "rgb(var(--color-brand-800, 12 105 137) / <alpha-value>)",
          900: "rgb(var(--color-brand-900, 11 85 112) / <alpha-value>)",
          950: "rgb(var(--color-brand-950, 7 53 71) / <alpha-value>)",
        },
        // Escala de negros puros (antes neutral, para fondos/bordes).
        ink: {
          700: "#1F1F1F",
          800: "#141414",
          900: "#0A0A0A",
          950: "#000000",
        },
      },
    },
  },
  plugins: [
    // Redefine las utilidades font-* para que además del peso fijen la FAMILIA
    // correcta. Sin esto, `font-black` y `font-semibold` caerían en silencio a
    // Bold/Regular, porque los TTF estáticos de Inter no comparten familia
    // interna (ver el detalle en src/theme/fonts.js).
    //
    // Se hace así, y no renombrando las clases a font-display/font-body, para
    // que las ~130 clases font-* que ya existen en las pantallas sigan
    // funcionando sin tocar una sola.
    plugin(({ addUtilities }) => {
      addUtilities(fontUtilities);
    }),
  ],
}
