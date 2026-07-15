import { Tabs } from "expo-router";
import React from "react";
import { Platform, Text } from "react-native";

export default function CoachLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#10b981", // Verde esmeralda para pestaña activa
        tabBarInactiveTintColor: "#a3a3a3", // Gris neutro para pestaña inactiva
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#0a0a0a", // Fondo negro mate
          borderTopColor: "#171717",
          paddingBottom: Platform.OS === "ios" ? 20 : 10,
          height: Platform.OS === "ios" ? 88 : 68,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "bold",
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Panel",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>📊</Text>
          ),
        }}
      />

      <Tabs.Screen
        name="students"
        options={{
          title: "Alumnos",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>👥</Text>
          ),
        }}
      />
    </Tabs>
  );
}
