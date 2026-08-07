import React, { useState, useCallback } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { localStore } from "@/database/localStore";

interface TemplateExerciseSummary {
  exercise_id: string;
  name: string;
  target_sets: number;
  target_reps: string;
  target_rpe?: number;
}

interface RoutineTemplateWithExercises {
  id: string;
  professional_id: string;
  name: string;
  description?: string;
  exercises: TemplateExerciseSummary[];
}

export default function CoachTemplatesScreen() {
  const router = useRouter();
  const [templates, setTemplates] = useState<RoutineTemplateWithExercises[]>([]);

  // useFocusEffect recarga la lista cada vez que la pantalla de plantillas gana el foco.
  useFocusEffect(
    useCallback(() => {
      const stored = localStore.getObject<RoutineTemplateWithExercises[]>("routine_templates");
      setTemplates(stored || []);
    }, [])
  );

  const handleCreateNew = () => {
    router.push("/(coach)/templates/create");
  };

  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1 px-6 pt-4" edges={["top", "left", "right"]}>
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-3xl font-black text-white">Plantillas</Text>
            <Text className="text-neutral-400 text-xs mt-1 font-normal">
              Biblioteca de rutinas reutilizables
            </Text>
          </View>
          {templates.length > 0 && (
            <TouchableOpacity
              onPress={handleCreateNew}
              activeOpacity={0.8}
              className="bg-brand-500 w-10 h-10 rounded-full justify-center items-center"
            >
              <Text className="text-ink-950 font-black text-xl">+</Text>
            </TouchableOpacity>
          )}
        </View>

        {templates.length === 0 ? (
          <View className="flex-1 justify-center items-center pb-12">
            <View className="w-20 h-20 bg-ink-900 border border-ink-800 rounded-full justify-center items-center mb-4">
              <Text className="text-3xl">📋</Text>
            </View>
            <Text className="text-xl font-bold text-white text-center">
              No tienes plantillas creadas
            </Text>
            <Text className="text-neutral-400 text-center text-sm mt-2 mb-8 px-8 font-normal">
              Crea bloques de entrenamiento base (ej: Push, Pull, Legs) para asignarlos rápidamente a tus alumnos.
            </Text>
            <TouchableOpacity
              onPress={handleCreateNew}
              activeOpacity={0.8}
              className="bg-brand-500 px-6 py-3.5 rounded-2xl shadow-lg shadow-brand-500/10"
            >
              <Text className="text-ink-950 font-bold text-sm">
                Crear Primera Plantilla
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
          >
            {templates.map((item) => (
              <View
                key={item.id}
                className="bg-ink-900 border border-ink-800 rounded-2xl p-5 mb-4"
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 pr-2">
                    <Text className="text-lg font-bold text-white">
                      {item.name}
                    </Text>
                    {item.description ? (
                      <Text className="text-neutral-400 text-xs mt-1 leading-relaxed font-normal">
                        {item.description}
                      </Text>
                    ) : null}
                  </View>
                  <View className="bg-brand-500/10 border border-brand-500/20 px-2.5 py-1 rounded-full">
                    <Text className="text-[10px] font-semibold text-brand-500 uppercase">
                      {item.exercises.length}{" "}
                      {item.exercises.length === 1 ? "ejercicio" : "ejercicios"}
                    </Text>
                  </View>
                </View>

                {/* Vista previa compacta de ejercicios en la tarjeta */}
                <View className="border-t border-ink-800/60 mt-4 pt-3">
                  {item.exercises.slice(0, 3).map((ex, index) => (
                    <Text key={index} className="text-neutral-400 text-xs mt-1">
                      • {ex.name} ({ex.target_sets}x{ex.target_reps})
                    </Text>
                  ))}
                  {item.exercises.length > 3 ? (
                    <Text className="text-neutral-500 text-[10px] mt-2 italic pl-2 font-normal">
                      Y {item.exercises.length - 3} más...
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}
