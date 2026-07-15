import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import "../global.css";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      {/* Usamos un Stack de pantallas sin barra superior nativa */}
      <Stack screenOptions={{ headerShown: false }}>
        {/* 1. Pantalla de Bienvenida (Login) */}
        <Stack.Screen name="index" />
        {/* 2. Grupo de pantallas del Alumno */}
        <Stack.Screen name="(student)" />
        {/* 3. Grupo de pantallas del Entrenador */}
        <Stack.Screen name="(coach)" />
      </Stack>
    </ThemeProvider>
  );
}
