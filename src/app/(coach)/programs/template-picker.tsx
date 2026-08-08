import { useState, useMemo } from "react";
import { View, Text } from "react-native";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { RoutineTemplate } from "@/interfaces/workout";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import { Card, EmptyState, PressableScale, Screen, ScreenScrollView, SearchBar } from "@/components/ui";

// Ver `templates/exercise-picker.tsx` para el porqué de este canal (borrador
// MMKV en vez de un callback de retorno, que expo-router no ofrece).
const DRAFT_KEY = "program_draft_queue";

interface QueueItem {
  key: string;
  template_id: string;
  template_name: string;
  exercise_count: number;
}

export default function TemplatePickerSheet() {
  const accent = useAccentTheme();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  // El catálogo de plantillas no cambia durante el flujo de este sheet — se
  // lee una sola vez, a diferencia de `assign.tsx` que sí lo recarga en cada
  // foco (el coach puede volver ahí después de crear una plantilla nueva).
  const [templates] = useState<RoutineTemplate[]>(
    () => localStore.getObject<RoutineTemplate[]>("routine_templates") || []
  );

  const [queue, setQueue] = useState<QueueItem[]>(
    () => localStore.getObject<QueueItem[]>(DRAFT_KEY) || []
  );

  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) return templates;
    return templates.filter((t) => t.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [templates, searchQuery]);

  // A diferencia del creador de plantillas, aquí SÍ se permite repetir: un
  // programa real alterna las mismas rutinas (Push, Pull, Legs, Push...).
  const handleAdd = (template: RoutineTemplate) => {
    const updated: QueueItem[] = [
      ...queue,
      {
        key: `day-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        template_id: template.id,
        template_name: template.name,
        exercise_count: template.exercises?.length ?? 0,
      },
    ];
    localStore.set(DRAFT_KEY, updated);
    setQueue(updated);
  };

  return (
    <Screen>
      <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
        <Text className="text-lg font-black text-white">Mis Plantillas</Text>
        <PressableScale
          onPress={() => router.back()}
          haptic="light"
          accessibilityRole="button"
          className="bg-ink-800 px-4 py-1.5 rounded-full"
        >
          <Text className="text-brand-400 font-bold text-xs">Listo</Text>
        </PressableScale>
      </View>

      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Buscar plantilla..."
        className="mx-6 mt-4 mb-2"
      />

      <ScreenScrollView withinTabs={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12 }}>
        {templates.length === 0 ? (
          <EmptyState
            icon="doc.text"
            title="Aún no tienes plantillas"
            description="Crea una rutina en la pestaña Plantillas para poder asignarla."
            className="mt-4"
          />
        ) : (
          filteredTemplates.map((template) => {
            const timesInQueue = queue.filter((q) => q.template_id === template.id).length;
            const exerciseCount = template.exercises?.length ?? 0;

            return (
              <Card
                key={template.id}
                padding="sm"
                onPress={() => handleAdd(template)}
                className="mb-3 flex-row justify-between items-center"
              >
                <View className="flex-1 pr-4">
                  <Text className="text-white font-bold text-sm mb-1">{template.name}</Text>
                  <View className="flex-row items-center">
                    <Text className="text-[10px] text-brand-400 font-bold uppercase">
                      {exerciseCount} {exerciseCount === 1 ? "ejercicio" : "ejercicios"}
                    </Text>
                    {timesInQueue > 0 ? (
                      <>
                        <Text className="text-[10px] text-neutral-500 mx-2 font-normal">•</Text>
                        <Text className="text-[10px] text-neutral-400 font-normal">
                          {timesInQueue}x en la cola
                        </Text>
                      </>
                    ) : null}
                  </View>
                </View>

                <View className="w-8 h-8 rounded-full justify-center items-center bg-brand-500">
                  <SymbolView name="plus" tintColor={accent.onBrand} size={16} />
                </View>
              </Card>
            );
          })
        )}
      </ScreenScrollView>
    </Screen>
  );
}
