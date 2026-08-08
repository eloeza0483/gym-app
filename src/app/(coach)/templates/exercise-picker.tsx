import { useState, useMemo } from "react";
import { View, Text, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import { Exercise, TemplateExercise } from "@/interfaces/workout";
import * as templateBuilder from "@/utils/templateBuilder";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import { Card, Chip, PressableScale, Screen, ScreenScrollView, SearchBar } from "@/components/ui";

// Borrador compartido con `templates/create.tsx`. Se escribe ahí antes de
// navegar a este sheet (snapshot de `selectedExercises`) y se relee en el
// `useFocusEffect` de `create.tsx` al volver — ver HISTORY.md § Módulo de
// Plantillas (Paso 16) para el porqué de este canal en vez de un callback.
const DRAFT_KEY = "template_draft_exercises";

// Mismo array que `exercises/library.tsx` del Alumno y que tenía
// `templates/create.tsx` — duplicado a propósito, ver la nota original ahí.
const categories = [
  { label: "Todos", value: "all" },
  { label: "Pecho", value: "chest" },
  { label: "Espalda", value: "back" },
  { label: "Piernas", value: "legs" },
  { label: "Hombros", value: "shoulders" },
  { label: "Brazos", value: "arms" },
];

export default function ExercisePickerSheet() {
  const accent = useAccentTheme();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Semilla desde el borrador que `create.tsx` acaba de escribir. Cada tap
  // abajo escribe a MMKV y a este estado en el mismo handler (igual que
  // `persistRelations` en `students.tsx`), así que no hace falta re-leer.
  const [addedExercises, setAddedExercises] = useState<TemplateExercise[]>(
    () => localStore.getObject<TemplateExercise[]>(DRAFT_KEY) || []
  );

  const filteredCatalog = useMemo(() => {
    return EXERCISES_CATALOG.filter((ex) => {
      const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || ex.body_part === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  const handleAdd = (exercise: Exercise) => {
    const updated = templateBuilder.addExerciseFromCatalog(addedExercises, exercise);
    localStore.set(DRAFT_KEY, updated);
    setAddedExercises(updated);
  };

  return (
    <Screen>
      <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
        <Text className="text-lg font-black text-white">Catálogo de Ejercicios</Text>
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
        placeholder="Buscar por nombre (ej: Press de Banca)..."
        className="mx-6 mt-4 mb-2"
      />

      <View className="py-2">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
        >
          {categories.map((cat) => (
            <Chip
              key={cat.value}
              label={cat.label}
              selected={selectedCategory === cat.value}
              onPress={() => setSelectedCategory(cat.value)}
            />
          ))}
        </ScrollView>
      </View>

      <ScreenScrollView withinTabs={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12 }}>
        {filteredCatalog.map((ex) => {
          // El fondo/borde "ya agregado" que tenía la versión anterior
          // (bg-ink-900/40, border-ink-800/60) pisaría las clases propias de
          // `Card` — mismo problema de orden-de-cascada que ya documenta
          // `PressableScale`. El check vs. "+" del ícono ya comunica el estado.
          const isAlreadyAdded = addedExercises.some((item) => item.exercise_id === ex.id);
          return (
            <Card
              key={ex.id}
              padding="sm"
              onPress={() => handleAdd(ex)}
              className="mb-3 flex-row justify-between items-center"
            >
              <View className="flex-1 pr-4">
                <Text className="text-white font-bold text-sm mb-1">{ex.name}</Text>
                <View className="flex-row items-center gap-2">
                  <Text className="text-[10px] text-brand-400 font-bold uppercase">{ex.body_part}</Text>
                  <Text className="text-[10px] text-neutral-500 font-normal">•</Text>
                  <Text className="text-[10px] text-neutral-400 font-normal">{ex.equipment}</Text>
                </View>
              </View>

              <View
                className={`w-8 h-8 rounded-full justify-center items-center ${
                  isAlreadyAdded ? "bg-brand-500/20" : "bg-brand-500"
                }`}
              >
                <SymbolView
                  name={isAlreadyAdded ? "checkmark" : "plus"}
                  tintColor={isAlreadyAdded ? accent.brand : accent.onBrand}
                  size={16}
                />
              </View>
            </Card>
          );
        })}
      </ScreenScrollView>
    </Screen>
  );
}
