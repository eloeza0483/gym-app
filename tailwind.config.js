/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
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
  plugins: [],
}
