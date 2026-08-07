import { useMemo, useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import { colors } from "@/theme/tokens";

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
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        {/* Header */}
        <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
          <TouchableOpacity onPress={() => router.back()}>
            <Text className="text-brand-400 font-bold text-sm">Cerrar</Text>
          </TouchableOpacity>
          <Text className="text-lg font-black text-white">Biblioteca de Ejercicios</Text>
          <View className="w-14" />
        </View>

        {/* Campo de Búsqueda */}
        <View className="px-6 pt-4 pb-2">
          <View className="flex-row items-center bg-ink-900 border border-ink-800 rounded-xl px-3 py-2">
            <SymbolView name="magnifyingglass" tintColor={colors.iconMuted} size={18} />
            <TextInput
              placeholder="Buscar por nombre (ej: Press de Banca)..."
              placeholderTextColor={colors.textPlaceholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
              className="flex-1 text-white text-sm ml-2 font-medium"
            />
          </View>
        </View>

        {/* Chips de Categorías */}
        <View className="py-2">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24 }}
          >
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.value;
              return (
                <TouchableOpacity
                  key={cat.value}
                  onPress={() => setSelectedCategory(cat.value)}
                  className={`mr-2 px-4 py-2 rounded-full border ${
                    isSelected
                      ? "bg-brand-500 border-brand-500"
                      : "bg-ink-900 border-ink-800"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      isSelected ? "text-ink-950" : "text-neutral-400"
                    }`}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Lista de Resultados del Catálogo */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40 }}
        >
          {filteredCatalog.map((ex) => (
            <TouchableOpacity
              key={ex.id}
              onPress={() => router.push(`/(student)/exercises/${ex.id}`)}
              activeOpacity={0.7}
              className="flex-row justify-between items-center p-4 mb-3 rounded-2xl border bg-ink-900 border-ink-800"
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
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
