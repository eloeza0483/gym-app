import { Tabs } from "expo-router";
import { Platform } from "react-native";

export default function StudentLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#10b981", // Verde esmeralda para pestaña activa
        tabBarInactiveTintColor: "#a3a3a3", // Gris neutro para pestaña inactiva
        headerShown: false, // Oculta la barra de título superior nativa (la maquetaremos a mano)
        tabBarStyle: {
          backgroundColor: "#0a0a0a", // Fondo negro mate
          borderTopColor: "#171717", // Borde superior sutil gris oscuro
          paddingBottom: Platform.OS === "ios" ? 20 : 10, // Ajuste para el margen inferior según el notch
          height: Platform.OS === "ios" ? 88 : 68,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "bold",
        },
      }}
    >
      {/* Definimos cada una de las pestañas */}
      <Tabs.Screen
        name="home"
        options={{
          title: "Inicio",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>🏠</Text>
          ),
        }}
      />

      <Tabs.Screen
        name="active-workout"
        options={{
          title: "Entrenar",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>🏋️‍♂️</Text>
          ),
        }}
      />

      <Tabs.Screen
        name="progress"
        options={{
          title: "Progreso",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>📈</Text>
          ),
        }}
      />
    </Tabs>
  );
}

// Pequeño componente interno para renderizar los iconos de texto/emojis
import { Text } from "react-native";
