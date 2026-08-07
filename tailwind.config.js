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
        // Color de marca (antes emerald). Base #27c8f5.
        brand: {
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
