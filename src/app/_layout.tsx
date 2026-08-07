import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { localStore } from "../database/localStore";

import "../global.css";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const segments = useSegments();
  const router = useRouter();
  const colorScheme = useColorScheme();

  useEffect(() => {
    const userRole = localStore.getString("user_role");

    // Verificamos si el usuario ya está dentro de alguna carpeta privada
    const inAuthGroup =
      segments[0] === "(student)" || segments[0] === "(coach)";
    // Si ya tiene rol y está en el Login (fuera del grupo privado), lo redirigimos
    if (userRole === "student" && !inAuthGroup) {
      router.replace("/(student)/(tabs)/home");
    } else if (userRole === "coach" && !inAuthGroup) {
      router.replace("/(coach)/(tabs)/dashboard");
    } else if (!userRole && inAuthGroup) {
      // Sin rol dentro de una ruta privada → expulsar al login
      router.replace("/");
    }
  }, [segments]);
  return (
    // GestureHandlerRootView en la raíz: requisito de react-native-gesture-handler
    // para que los gestos (swipe en listas) funcionen en toda la app.
    <GestureHandlerRootView style={{ flex: 1 }}>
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
    </GestureHandlerRootView>
  );
}
