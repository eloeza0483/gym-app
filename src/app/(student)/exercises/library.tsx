import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import { colors } from "@/theme/tokens";
import {
  Card,
  EmptyState,
  PressableScale,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SearchBar,
} from "@/components/ui";

// Mismas categorías que el buscador de plantillas del Coach
// (templates/create.tsx) — duplicado a propósito, es una lista chica y
// estable, no vale la pena una constante compartida entre Coach y Alumno.
const categories = [
  { label: "Todos", value: "all" },
  { label: "Pecho", value: "chest" },
  { label: "Espalda", value: "back" },
  { label: "Piernas", value: "legs" },
  { label: "Hombros", value: "shoulders" },
  { label: "Brazos", value: "arms" },
];

export default function ExerciseLibraryScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filteredCatalog = useMemo(() => {
    return EXERCISES_CATALOG.filter((ex) => {
      const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || ex.body_part === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <Screen>
      <ScreenHeader
        variant="stacked"
        title="Biblioteca de Ejercicios"
        left={{ label: "Cerrar", onPress: () => router.back() }}
      />

      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Buscar por nombre (ej: Press de Banca)..."
        className="mx-6 mt-4 mb-2"
      />

      {/* Chips de Categorías */}
      <View className="py-2">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.value;
            return (
              <PressableScale
                key={cat.value}
                onPress={() => setSelectedCategory(cat.value)}
                haptic="selection"
                className={`px-4 py-2 rounded-full border ${
                  isSelected ? "bg-brand-500 border-brand-500" : "bg-ink-900 border-ink-800"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    isSelected ? "text-ink-950" : "text-neutral-400"
                  }`}
                >
                  {cat.label}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>

      {/* Lista de Resultados del Catálogo */}
      {filteredCatalog.length === 0 ? (
        // El catálogo es estático y nunca está vacío, así que este vacío
        // siempre significa "los filtros no dan resultados". Antes de la
        // migración esta pantalla simplemente quedaba en blanco.
        <EmptyState
          variant="centered"
          icon="magnifyingglass"
          title="Sin resultados"
          description={
            searchQuery
              ? `Ningún ejercicio coincide con "${searchQuery}" en esta categoría.`
              : "No hay ejercicios en esta categoría."
          }
          action={
            searchQuery
              ? {
                  label: "Limpiar búsqueda",
                  onPress: () => setSearchQuery(""),
                  icon: "xmark.circle.fill",
                }
              : undefined
          }
        />
      ) : (
        <ScreenScrollView
          withinTabs={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12 }}
        >
          {filteredCatalog.map((ex) => (
            <Card
              key={ex.id}
              padding="sm"
              onPress={() => router.push(`/(student)/exercises/${ex.id}`)}
              className="flex-row justify-between items-center mb-3"
            >
              <View className="flex-1 pr-4">
                <Text className="text-white font-bold text-sm mb-1">{ex.name}</Text>
                <View className="flex-row items-center gap-2">
                  <Text className="text-[10px] text-brand-400 font-bold uppercase">
                    {ex.body_part}
                  </Text>
                  <Text className="text-[10px] text-neutral-500 font-normal">•</Text>
                  <Text className="text-[10px] text-neutral-400 font-normal">{ex.equipment}</Text>
                </View>
              </View>

              <View className="w-8 h-8 justify-center items-center">
                <SymbolView name="chevron.right" tintColor={colors.iconSubtle} size={16} />
              </View>
            </Card>
          ))}
        </ScreenScrollView>
      )}
    </Screen>
  );
}
