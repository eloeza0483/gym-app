import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import { Exercise } from "@/interfaces/workout";

interface SelectedExercise {
  exercise_id: string;
  name: string;
  target_sets: number;
  target_reps: string;
  target_rpe: number;
}

interface RoutineTemplateWithExercises {
  id: string;
  professional_id: string;
  name: string;
  description?: string;
  exercises: SelectedExercise[];
}

export default function CreateTemplateScreen() {
  const router = useRouter();

  // Estados del formulario principal
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedExercises, setSelectedExercises] = useState<SelectedExercise[]>([]);

  // Estados del Buscador de Ejercicios
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showSearchPanel, setShowSearchPanel] = useState(false);

  // Estado del Acordeón (guarda el índice del ejercicio expandido)
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  // Categorías de filtro
  const categories = [
    { label: "Todos", value: "all" },
    { label: "Pecho", value: "chest" },
    { label: "Espalda", value: "back" },
    { label: "Piernas", value: "legs" },
    { label: "Hombros", value: "shoulders" },
    { label: "Brazos", value: "arms" },
  ];

  // Filtrado de ejercicios en base a búsqueda y categoría
  const filteredCatalog = useMemo(() => {
    return EXERCISES_CATALOG.filter((ex) => {
      const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || ex.body_part === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  // Manejar adición de ejercicio
  const handleAddExercise = (exercise: Exercise) => {
    const newEx: SelectedExercise = {
      exercise_id: exercise.id,
      name: exercise.name,
      target_sets: 3,
      target_reps: "10",
      target_rpe: 8,
    };
    const updated = [...selectedExercises, newEx];
    setSelectedExercises(updated);
    // Expandir automáticamente el último ejercicio agregado
    setExpandedIndex(updated.length - 1);
    setShowSearchPanel(false);
    setSearchQuery("");
  };

  // Manejar actualización de valores del ejercicio en el acordeón
  const updateExerciseValue = (
    index: number,
    key: keyof SelectedExercise,
    value: any
  ) => {
    const updated = [...selectedExercises];
    updated[index] = { ...updated[index], [key]: value };
    setSelectedExercises(updated);
  };

  // Eliminar ejercicio de la lista
  const handleRemoveExercise = (index: number) => {
    const updated = selectedExercises.filter((_, i) => i !== index);
    setSelectedExercises(updated);
    setExpandedIndex(null);
  };

  // Guardar plantilla en MMKV
  const handleSave = () => {
    if (!name.trim()) {
      alert("Por favor ingresa un nombre para la rutina.");
      return;
    }
    if (selectedExercises.length === 0) {
      alert("Por favor agrega al menos un ejercicio a la rutina.");
      return;
    }

    const newTemplate: RoutineTemplateWithExercises = {
      id: `temp-${Date.now()}`,
      professional_id: "coach-1", // ID simulado
      name: name.trim(),
      description: description.trim() || undefined,
      exercises: selectedExercises,
    };

    const existingTemplates =
      localStore.getObject<RoutineTemplateWithExercises[]>("routine_templates") || [];

    localStore.set("routine_templates", [...existingTemplates, newTemplate]);
    router.back();
  };

  return (
    <View className="flex-1 bg-neutral-950">
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          {/* Cabecera */}
          <View className="flex-row justify-between items-center px-6 py-4 border-b border-neutral-900">
            <TouchableOpacity onPress={() => router.back()}>
              <Text className="text-neutral-400 text-sm font-semibold">Cancelar</Text>
            </TouchableOpacity>
            <Text className="text-base font-extrabold text-white">Nueva Plantilla</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text className="text-emerald-500 text-sm font-bold">Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 60 }}
          >
            {/* Formulario de información de rutina */}
            <View className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 mb-6">
              <Text className="text-[10px] font-bold text-emerald-500 uppercase mb-2">
                Datos de la Rutina
              </Text>
              <TextInput
                placeholder="Nombre (ej: Día de Empuje)"
                placeholderTextColor="#737373"
                value={name}
                onChangeText={setName}
                className="text-white text-base font-bold pb-3 border-b border-neutral-800"
              />
              <TextInput
                placeholder="Descripción (ej: Enfoque pecho y tríceps)"
                placeholderTextColor="#737373"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={2}
                className="text-neutral-400 text-xs mt-3 h-12 leading-relaxed"
                style={{ textAlignVertical: "top" }}
              />
            </View>

            {/* Listado de ejercicios agregados */}
            <View className="mb-6">
              <Text className="text-sm font-bold text-white mb-3">
                Ejercicios ({selectedExercises.length})
              </Text>

              {selectedExercises.map((ex, index) => {
                const isExpanded = expandedIndex === index;
                return (
                  <View
                    key={index}
                    className="bg-neutral-900 border border-neutral-800 rounded-2xl mb-3 overflow-hidden"
                  >
                    {/* Encabezado del Acordeón */}
                    <TouchableOpacity
                      onPress={() => setExpandedIndex(isExpanded ? null : index)}
                      activeOpacity={0.8}
                      className="flex-row justify-between items-center p-4 bg-neutral-900"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="text-white font-bold text-sm">
                          {ex.name}
                        </Text>
                        <Text className="text-neutral-400 text-[11px] mt-0.5">
                          {ex.target_sets} series • {ex.target_reps} reps • RPE {ex.target_rpe}
                        </Text>
                      </View>
                      <SymbolView
                        name={{
                          ios: isExpanded ? "chevron.up" : "chevron.down",
                          android: isExpanded ? "keyboard_arrow_up" : "keyboard_arrow_down",
                        }}
                        size={18}
                        tintColor="#a3a3a3"
                      />
                    </TouchableOpacity>

                    {/* Contenido expandido del Acordeón */}
                    {isExpanded && (
                      <View className="px-4 pb-5 pt-2 border-t border-neutral-800/50 bg-neutral-900/60">
                        {/* Selector de series */}
                        <View className="flex-row justify-between items-center mb-4">
                          <Text className="text-neutral-300 text-xs font-semibold">
                            Series Objetivo
                          </Text>
                          <View className="flex-row items-center bg-neutral-800 rounded-xl px-1 py-1">
                            <TouchableOpacity
                              onPress={() =>
                                updateExerciseValue(
                                  index,
                                  "target_sets",
                                  Math.max(1, ex.target_sets - 1)
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-neutral-700 justify-center items-center"
                            >
                              <Text className="text-white font-bold">-</Text>
                            </TouchableOpacity>
                            <Text className="text-white px-4 font-bold text-sm">
                              {ex.target_sets}
                            </Text>
                            <TouchableOpacity
                              onPress={() =>
                                updateExerciseValue(
                                  index,
                                  "target_sets",
                                  Math.min(10, ex.target_sets + 1)
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-neutral-700 justify-center items-center"
                            >
                              <Text className="text-white font-bold">+</Text>
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Rango de repeticiones */}
                        <View className="flex-row justify-between items-center mb-4">
                          <Text className="text-neutral-300 text-xs font-semibold">
                            Repeticiones
                          </Text>
                          <TextInput
                            value={ex.target_reps}
                            onChangeText={(text) =>
                              updateExerciseValue(index, "target_reps", text)
                            }
                            placeholder="ej: 8-12 o 10"
                            placeholderTextColor="#737373"
                            className="bg-neutral-800 text-white px-3 py-2 rounded-xl text-center font-bold text-xs w-28"
                          />
                        </View>

                        {/* Selector de RPE */}
                        <View className="mb-4">
                          <Text className="text-neutral-300 text-xs font-semibold mb-2">
                            RPE Objetivo: {ex.target_rpe}
                          </Text>
                          <View className="flex-row justify-between">
                            {[6, 7, 8, 9, 10].map((rpeVal) => (
                              <TouchableOpacity
                                key={rpeVal}
                                onPress={() =>
                                  updateExerciseValue(index, "target_rpe", rpeVal)
                                }
                                className={`w-[18%] py-2 rounded-lg items-center ${
                                  ex.target_rpe === rpeVal
                                    ? "bg-emerald-500"
                                    : "bg-neutral-800"
                                }`}
                              >
                                <Text
                                  className={`text-xs font-bold ${
                                    ex.target_rpe === rpeVal
                                      ? "text-neutral-950"
                                      : "text-white"
                                  }`}
                                >
                                  {rpeVal}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>

                        {/* Botón de eliminación */}
                        <TouchableOpacity
                          onPress={() => handleRemoveExercise(index)}
                          className="bg-red-500/10 border border-red-500/20 py-2.5 rounded-xl mt-2 items-center flex-row justify-center"
                        >
                          <SymbolView
                            name={{ ios: "trash", android: "delete" }}
                            size={14}
                            tintColor="#ef4444"
                          />
                          <Text className="text-red-500 text-xs font-bold ml-2">
                            Eliminar Ejercicio
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}

              {selectedExercises.length === 0 && (
                <View className="bg-neutral-900/40 border border-dashed border-neutral-800 rounded-2xl p-6 items-center justify-center">
                  <Text className="text-neutral-500 text-xs text-center leading-relaxed">
                    No has agregado ningún ejercicio a esta rutina. Usa el botón inferior para buscar y seleccionar.
                  </Text>
                </View>
              )}
            </View>

            {/* Panel de Búsqueda de Ejercicios */}
            {showSearchPanel ? (
              <View className="bg-neutral-900 border border-neutral-800 rounded-3xl p-4 mt-2">
                <View className="flex-row justify-between items-center mb-3">
                  <Text className="text-white font-extrabold text-sm">Buscar Ejercicio</Text>
                  <TouchableOpacity
                    onPress={() => setShowSearchPanel(false)}
                    className="p-1"
                  >
                    <SymbolView
                      name={{ ios: "xmark.circle.fill", android: "cancel" }}
                      size={16}
                      tintColor="#737373"
                    />
                  </TouchableOpacity>
                </View>

                {/* Input de búsqueda */}
                <View className="bg-neutral-800 rounded-xl flex-row items-center px-3 mb-3">
                  <SymbolView
                    name={{ ios: "magnifyingglass", android: "search" }}
                    size={14}
                    tintColor="#737373"
                  />
                  <TextInput
                    placeholder="Escribe el nombre del ejercicio..."
                    placeholderTextColor="#737373"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    className="text-white text-xs py-2.5 ml-2 flex-1 font-semibold"
                  />
                </View>

                {/* Filtro horizontal de categorías */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 10 }}
                  className="flex-row mb-3"
                >
                  {categories.map((cat) => (
                    <TouchableOpacity
                      key={cat.value}
                      onPress={() => setSelectedCategory(cat.value)}
                      className={`px-3 py-1.5 rounded-full mr-2 border ${
                        selectedCategory === cat.value
                          ? "bg-emerald-500 border-emerald-500"
                          : "bg-neutral-800 border-neutral-700"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          selectedCategory === cat.value ? "text-neutral-950" : "text-neutral-300"
                        }`}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Resultados filtrados */}
                <View className="max-h-60">
                  <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                    {filteredCatalog.map((ex) => (
                      <TouchableOpacity
                        key={ex.id}
                        onPress={() => handleAddExercise(ex)}
                        className="flex-row justify-between items-center py-3 border-b border-neutral-800/40"
                      >
                        <View className="flex-1 pr-2">
                          <Text className="text-white text-xs font-bold">{ex.name}</Text>
                          <Text className="text-neutral-400 text-[9px] mt-0.5 capitalize">
                            {ex.body_part} • {ex.equipment}
                          </Text>
                        </View>
                        <SymbolView
                          name={{ ios: "plus.circle.fill", android: "add_circle" }}
                          size={18}
                          tintColor="#10b981"
                        />
                      </TouchableOpacity>
                    ))}
                    {filteredCatalog.length === 0 && (
                      <Text className="text-neutral-500 text-xs text-center py-4">
                        Sin resultados para tu búsqueda.
                      </Text>
                    )}
                  </ScrollView>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setShowSearchPanel(true)}
                activeOpacity={0.8}
                className="bg-neutral-900 border border-neutral-800 py-3.5 rounded-2xl items-center flex-row justify-center"
              >
                <SymbolView
                  name={{ ios: "plus", android: "add" }}
                  size={14}
                  tintColor="#10b981"
                />
                <Text className="text-emerald-500 font-extrabold text-xs ml-2">Agregar Ejercicio</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
