import React, { useState, useCallback } from "react";
import { Text, View } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { localStore } from "@/database/localStore";
import {
  Card,
  EmptyState,
  Pill,
  PressableScale,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SkeletonCard,
  SwipeableRow,
} from "@/components/ui";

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
  const [isLoading, setIsLoading] = useState(true);

  // useFocusEffect recarga la lista cada vez que la pantalla de plantillas gana el foco.
  useFocusEffect(
    useCallback(() => {
      const stored = localStore.getObject<RoutineTemplateWithExercises[]>("routine_templates");
      setTemplates(stored || []);
      setIsLoading(false);
    }, [])
  );

  const handleCreateNew = () => {
    router.push("/(coach)/templates/create");
  };

  const handleDeleteTemplate = (id: string) => {
    const updated = templates.filter((t) => t.id !== id);
    localStore.set("routine_templates", updated);
    setTemplates(updated);
  };

  return (
    <Screen className="px-6 pt-4">
      <ScreenHeader
        title="Plantillas"
        subtitle="Biblioteca de rutinas reutilizables"
        right={
          templates.length > 0 ? (
            <PressableScale
              onPress={handleCreateNew}
              haptic="light"
              accessibilityRole="button"
              className="bg-brand-500 w-10 h-10 rounded-full justify-center items-center"
            >
              <Text className="text-ink-950 font-black text-xl">+</Text>
            </PressableScale>
          ) : undefined
        }
      />

      {isLoading ? (
        <ScreenScrollView>
          <SkeletonCard count={3} />
        </ScreenScrollView>
      ) : templates.length === 0 ? (
        <EmptyState
          variant="centered"
          icon="doc.text"
          title="No tienes plantillas creadas"
          description="Crea bloques de entrenamiento base (ej: Push, Pull, Legs) para asignarlos rápidamente a tus alumnos."
          action={{ label: "Crear Primera Plantilla", onPress: handleCreateNew }}
        />
      ) : (
        <ScreenScrollView>
          {templates.map((item) => (
            <SwipeableRow
              key={item.id}
              actionLabel="Eliminar"
              actionIcon="trash.fill"
              tone="danger"
              onAction={() => handleDeleteTemplate(item.id)}
              confirm={{
                title: "Eliminar plantilla",
                message: `"${item.name}" se borrará permanentemente. Los alumnos con un programa que la use dejarán de ver esa rutina.`,
                confirmLabel: "Eliminar",
              }}
            >
              <Card padding="md" className="mb-4">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 pr-2">
                    <Text className="text-lg font-bold text-white">{item.name}</Text>
                    {item.description ? (
                      <Text className="text-neutral-400 text-xs mt-1 leading-relaxed font-normal">
                        {item.description}
                      </Text>
                    ) : null}
                  </View>
                  <Pill
                    variant="brand"
                    label={`${item.exercises.length} ${
                      item.exercises.length === 1 ? "ejercicio" : "ejercicios"
                    }`}
                  />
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
              </Card>
            </SwipeableRow>
          ))}
        </ScreenScrollView>
      )}
    </Screen>
  );
}
