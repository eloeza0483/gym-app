import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import {
  Exercise,
  RoutineTemplate,
  TemplateExercise,
  TemplateSet,
  SetType,
  SET_TYPE_LABELS,
} from "@/interfaces/workout";

export default function CreateTemplateScreen() {
  const router = useRouter();

  // Estados del formulario principal
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedExercises, setSelectedExercises] = useState<TemplateExercise[]>([]);

  // Estados del Modal de Búsqueda de Ejercicios
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Categorías de filtro
  const categories = [
    { label: "Todos", value: "all" },
    { label: "Pecho", value: "chest" },
    { label: "Espalda", value: "back" },
    { label: "Piernas", value: "legs" },
    { label: "Hombros", value: "shoulders" },
    { label: "Brazos", value: "arms" },
  ];

  // Filtrado de catálogo en el Modal
  const filteredCatalog = useMemo(() => {
    return EXERCISES_CATALOG.filter((ex) => {
      const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || ex.body_part === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  // 1. Agregar ejercicio desde el Modal
  const handleAddExerciseFromModal = (exercise: Exercise) => {
    const newTemplateExercise: TemplateExercise = {
      id: `ex-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      exercise_id: exercise.id,
      name: exercise.name,
      order_position: selectedExercises.length + 1,
      sets: [
        {
          id: `set-1-${Date.now()}`,
          set_number: 1,
          type: "normal",
          target_reps: "10-12",
          target_rpe: 8,
        },
        {
          id: `set-2-${Date.now()}`,
          set_number: 2,
          type: "normal",
          target_reps: "10-12",
          target_rpe: 8,
        },
        {
          id: `set-3-${Date.now()}`,
          set_number: 3,
          type: "normal",
          target_reps: "10-12",
          target_rpe: 8,
        },
      ],
    };

    setSelectedExercises((prev) => [...prev, newTemplateExercise]);
  };

  // 2. Eliminar un ejercicio
  const handleRemoveExercise = (index: number) => {
    setSelectedExercises((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      return updated.map((item, i) => ({ ...item, order_position: i + 1 }));
    });
  };

  // 3. Reordenar ejercicios (Mover arriba / abajo)
  const handleMoveExercise = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === selectedExercises.length - 1)
    ) {
      return;
    }

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const updated = [...selectedExercises];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    // Recalcular posiciones
    const reordered = updated.map((item, i) => ({ ...item, order_position: i + 1 }));
    setSelectedExercises(reordered);
  };

  // 4. Agregar Serie a un Ejercicio
  const handleAddSet = (exerciseIndex: number) => {
    setSelectedExercises((prev) => {
      const updated = [...prev];
      const targetEx = { ...updated[exerciseIndex] };
      const currentSets = targetEx.sets;
      const lastSet = currentSets[currentSets.length - 1];

      const newSet: TemplateSet = {
        id: `set-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        set_number: currentSets.length + 1,
        type: lastSet ? lastSet.type : "normal",
        target_reps: lastSet ? lastSet.target_reps : "10-12",
        target_rpe: lastSet ? lastSet.target_rpe : 8,
      };

      targetEx.sets = [...currentSets, newSet];
      updated[exerciseIndex] = targetEx;
      return updated;
    });
  };

  // 5. Eliminar Serie
  const handleRemoveSet = (exerciseIndex: number, setIndex: number) => {
    setSelectedExercises((prev) => {
      const updated = [...prev];
      const targetEx = { ...updated[exerciseIndex] };
      if (targetEx.sets.length <= 1) return prev; // Mantener al menos 1 serie

      const filteredSets = targetEx.sets.filter((_, i) => i !== setIndex);
      targetEx.sets = filteredSets.map((s, i) => ({ ...s, set_number: i + 1 }));
      updated[exerciseIndex] = targetEx;
      return updated;
    });
  };

  // 6. Cambiar el tipo de serie (Ciclo: Normal -> Calentamiento -> Drop Set -> Al Fallo)
  const handleCycleSetType = (exerciseIndex: number, setIndex: number) => {
    const types: SetType[] = ["normal", "warmup", "drop", "failure"];
    setSelectedExercises((prev) => {
      const updated = [...prev];
      const targetEx = { ...updated[exerciseIndex] };
      const sets = [...targetEx.sets];
      const currentType = sets[setIndex].type;
      const nextIndex = (types.indexOf(currentType) + 1) % types.length;

      sets[setIndex] = { ...sets[setIndex], type: types[nextIndex] };
      targetEx.sets = sets;
      updated[exerciseIndex] = targetEx;
      return updated;
    });
  };

  // 7. Modificar campo de una serie (Reps o RPE)
  const handleUpdateSetField = (
    exerciseIndex: number,
    setIndex: number,
    field: "target_reps" | "target_rpe",
    value: string
  ) => {
    setSelectedExercises((prev) => {
      const updated = [...prev];
      const targetEx = { ...updated[exerciseIndex] };
      const sets = [...targetEx.sets];

      if (field === "target_reps") {
        sets[setIndex] = { ...sets[setIndex], target_reps: value };
      } else if (field === "target_rpe") {
        const parsed = parseFloat(value);
        sets[setIndex] = {
          ...sets[setIndex],
          target_rpe: isNaN(parsed) ? undefined : parsed,
        };
      }

      targetEx.sets = sets;
      updated[exerciseIndex] = targetEx;
      return updated;
    });
  };

  // 8. Alternar Grupo de Superserie (Ciclo: ninguno -> A -> B -> C -> ninguno)
  const handleToggleSuperset = (exerciseIndex: number) => {
    const groups = [undefined, "A", "B", "C"];
    setSelectedExercises((prev) => {
      const updated = [...prev];
      const currentGroup = updated[exerciseIndex].superset_group;
      const nextIndex = (groups.indexOf(currentGroup) + 1) % groups.length;

      updated[exerciseIndex] = {
        ...updated[exerciseIndex],
        superset_group: groups[nextIndex],
      };
      return updated;
    });
  };

  // 9. Actualizar el descanso planeado (segundos) de un ejercicio — alimenta
  // el temporizador automático en el Modo Entrenamiento del alumno.
  const handleUpdateRestSeconds = (exerciseIndex: number, value: string) => {
    const parsed = parseInt(value, 10);
    setSelectedExercises((prev) => {
      const updated = [...prev];
      updated[exerciseIndex] = {
        ...updated[exerciseIndex],
        rest_seconds: value.trim() === "" || isNaN(parsed) ? undefined : parsed,
      };
      return updated;
    });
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

    const newTemplate: RoutineTemplate = {
      id: `temp-${Date.now()}`,
      professional_id: "coach-1",
      name: name.trim(),
      description: description.trim() || undefined,
      exercises: selectedExercises,
    };

    const existingTemplates =
      localStore.getObject<RoutineTemplate[]>("routine_templates") || [];

    localStore.set("routine_templates", [...existingTemplates, newTemplate]);
    router.back();
  };

  // Renderizador del badge según el tipo de serie
  const renderSetTypeBadge = (type: SetType) => {
    switch (type) {
      case "warmup":
        return { label: "W", bg: "bg-amber-500/20", text: "text-amber-400" };
      case "drop":
        return { label: "D", bg: "bg-purple-500/20", text: "text-purple-400" };
      case "failure":
        return { label: "F", bg: "bg-rose-500/20", text: "text-rose-400" };
      default:
        return { label: "N", bg: "bg-ink-800", text: "text-neutral-400" };
    }
  };

  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          {/* Cabecera Principal */}
          <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
            <TouchableOpacity onPress={() => router.back()}>
              <Text className="text-neutral-400 text-sm font-semibold">Cancelar</Text>
            </TouchableOpacity>
            <Text className="text-base font-extrabold text-white">Nueva Plantilla</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text className="text-brand-500 text-sm font-bold">Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 }}
          >
            {/* Formulario de información de rutina */}
            <View className="bg-ink-900 border border-ink-800 rounded-2xl p-4 mb-6">
              <Text className="text-[10px] font-bold text-brand-500 uppercase tracking-widest mb-2">
                Información Básica
              </Text>
              <TextInput
                placeholder="Nombre de la Rutina (ej: Torso Enfoque Fuerza)"
                placeholderTextColor="#737373"
                value={name}
                onChangeText={setName}
                className="text-white text-base font-bold pb-3 border-b border-ink-800"
              />
              <TextInput
                placeholder="Descripción o notas (opcional)"
                placeholderTextColor="#737373"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={2}
                className="text-neutral-400 text-xs mt-3 h-12 leading-relaxed"
              />
            </View>

            {/* Listado de Ejercicios Agregados */}
            <View className="mb-4 flex-row justify-between items-center px-1">
              <Text className="text-sm font-black text-white uppercase tracking-wider">
                Ejercicios ({selectedExercises.length})
              </Text>
            </View>

            {selectedExercises.length === 0 ? (
              <View className="bg-ink-900/50 border border-dashed border-ink-800 rounded-2xl p-8 items-center mb-6">
                <SymbolView name="plus.circle.fill" tintColor="#27C8F5" size={40} />
                <Text className="text-white font-bold text-sm mt-3">Sin ejercicios agregados</Text>
                <Text className="text-neutral-500 text-xs text-center mt-1">
                  Toca el botón "+ Agregar Ejercicios" para abrir el buscador.
                </Text>
              </View>
            ) : (
              selectedExercises.map((exItem, exIdx) => (
                <View
                  key={exItem.id}
                  className="bg-ink-900 border border-ink-800 rounded-2xl p-4 mb-4"
                >
                  {/* Fila Superior: Nombre del Ejercicio + Controles de Ordenamiento */}
                  <View className="flex-row justify-between items-center mb-3">
                    <View className="flex-1 flex-row items-center space-x-2">
                      <Text className="text-brand-500 font-extrabold text-sm mr-2">
                        #{exItem.order_position}
                      </Text>
                      <Text className="text-white font-bold text-base flex-1" numberOfLines={1}>
                        {exItem.name}
                      </Text>

                      {/* Badge de Superserie */}
                      <TouchableOpacity
                        onPress={() => handleToggleSuperset(exIdx)}
                        className={`px-2 py-0.5 rounded-md ${
                          exItem.superset_group
                            ? "bg-indigo-500/20 border border-indigo-500/40"
                            : "bg-ink-800"
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-black ${
                            exItem.superset_group ? "text-indigo-400" : "text-neutral-500"
                          }`}
                        >
                          {exItem.superset_group
                            ? `Superserie ${exItem.superset_group}`
                            : "+ Superserie"}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Botones de Reordenamiento y Eliminar */}
                    <View className="flex-row items-center space-x-1 ml-2">
                      <TouchableOpacity
                        onPress={() => handleMoveExercise(exIdx, "up")}
                        disabled={exIdx === 0}
                        className="p-1 opacity-80"
                      >
                        <SymbolView
                          name="chevron.up"
                          tintColor={exIdx === 0 ? "#404040" : "#a3a3a3"}
                          size={18}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleMoveExercise(exIdx, "down")}
                        disabled={exIdx === selectedExercises.length - 1}
                        className="p-1 opacity-80"
                      >
                        <SymbolView
                          name="chevron.down"
                          tintColor={
                            exIdx === selectedExercises.length - 1 ? "#404040" : "#a3a3a3"
                          }
                          size={18}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleRemoveExercise(exIdx)}
                        className="p-1 ml-1"
                      >
                        <SymbolView name="trash.fill" tintColor="#ef4444" size={18} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Descanso planeado entre series */}
                  <View className="flex-row items-center justify-between py-2 px-1 mb-1">
                    <View className="flex-row items-center">
                      <SymbolView name="timer" tintColor="#737373" size={13} />
                      <Text className="text-[11px] font-bold text-neutral-500 ml-1.5">
                        Descanso (seg)
                      </Text>
                    </View>
                    <TextInput
                      value={exItem.rest_seconds !== undefined ? String(exItem.rest_seconds) : ""}
                      onChangeText={(val) => handleUpdateRestSeconds(exIdx, val)}
                      placeholder="90"
                      placeholderTextColor="#525252"
                      keyboardType="numeric"
                      className="w-16 bg-ink-950 text-white text-xs font-bold text-center py-1.5 rounded-lg border border-ink-800"
                    />
                  </View>

                  {/* Encabezado de la Tabla de Series */}
                  <View className="flex-row items-center py-2 px-1 border-b border-ink-800 mb-2">
                    <Text className="w-8 text-[10px] font-bold text-neutral-500 text-center">
                      SERIE
                    </Text>
                    <Text className="w-14 text-[10px] font-bold text-neutral-500 text-center">
                      TIPO
                    </Text>
                    <Text className="flex-1 text-[10px] font-bold text-neutral-500 text-center">
                      REPETICIONES
                    </Text>
                    <Text className="w-16 text-[10px] font-bold text-neutral-500 text-center">
                      RPE
                    </Text>
                    <View className="w-8" />
                  </View>

                  {/* Filas de Series Granulares */}
                  {exItem.sets.map((set, setIdx) => {
                    const badge = renderSetTypeBadge(set.type);
                    return (
                      <View
                        key={set.id}
                        className="flex-row items-center py-1.5 px-1 my-0.5 rounded-lg bg-ink-950/40"
                      >
                        {/* Número de Serie */}
                        <Text className="w-8 text-xs font-black text-neutral-400 text-center">
                          {set.set_number}
                        </Text>

                        {/* Botón selector de Tipo de Serie */}
                        <TouchableOpacity
                          onPress={() => handleCycleSetType(exIdx, setIdx)}
                          className={`w-12 py-1 rounded-md items-center justify-center ${badge.bg}`}
                        >
                          <Text className={`text-xs font-black ${badge.text}`}>
                            {badge.label}
                          </Text>
                        </TouchableOpacity>

                        {/* Input de Repeticiones Objetivo */}
                        <View className="flex-1 px-2">
                          <TextInput
                            value={set.target_reps}
                            onChangeText={(val) =>
                              handleUpdateSetField(exIdx, setIdx, "target_reps", val)
                            }
                            placeholder="10-12"
                            placeholderTextColor="#525252"
                            keyboardType="default"
                            className="bg-ink-900 text-white text-xs font-bold text-center py-1.5 rounded-lg border border-ink-800"
                          />
                        </View>

                        {/* Input de RPE Objetivo */}
                        <View className="w-16 px-1">
                          <TextInput
                            value={set.target_rpe !== undefined ? String(set.target_rpe) : ""}
                            onChangeText={(val) =>
                              handleUpdateSetField(exIdx, setIdx, "target_rpe", val)
                            }
                            placeholder="8"
                            placeholderTextColor="#525252"
                            keyboardType="numeric"
                            className="bg-ink-900 text-white text-xs font-bold text-center py-1.5 rounded-lg border border-ink-800"
                          />
                        </View>

                        {/* Botón Eliminar Serie */}
                        <TouchableOpacity
                          onPress={() => handleRemoveSet(exIdx, setIdx)}
                          className="w-8 items-center justify-center py-1"
                        >
                          <SymbolView name="xmark" tintColor="#737373" size={14} />
                        </TouchableOpacity>
                      </View>
                    );
                  })}

                  {/* Botón Agregar Serie */}
                  <TouchableOpacity
                    onPress={() => handleAddSet(exIdx)}
                    className="mt-3 bg-ink-800/80 py-2 rounded-xl flex-row justify-center items-center space-x-2 border border-ink-700/50"
                  >
                    <SymbolView name="plus" tintColor="#27C8F5" size={14} />
                    <Text className="text-brand-400 font-extrabold text-xs">Añadir Serie</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}

            {/* Botón Principal para abrir Modal de Ejercicios */}
            <TouchableOpacity
              onPress={() => setIsModalVisible(true)}
              activeOpacity={0.8}
              className="bg-brand-500 py-4 rounded-2xl flex-row justify-center items-center space-x-2 mt-2 shadow-lg shadow-brand-500/20"
            >
              <SymbolView name="plus.circle.fill" tintColor="#000000" size={20} />
              <Text className="text-ink-950 font-black text-sm uppercase tracking-wider">
                Agregar Ejercicios
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* MODAL DESPLEGABLE: Buscador de Ejercicios */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View className="flex-1 bg-ink-950">
          <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
            {/* Header del Modal */}
            <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
              <Text className="text-lg font-black text-white">Catálogo de Ejercicios</Text>
              <TouchableOpacity
                onPress={() => setIsModalVisible(false)}
                className="bg-ink-800 px-4 py-1.5 rounded-full"
              >
                <Text className="text-brand-400 font-bold text-xs">Listo</Text>
              </TouchableOpacity>
            </View>

            {/* Campo de Búsqueda */}
            <View className="px-6 pt-4 pb-2">
              <View className="flex-row items-center bg-ink-900 border border-ink-800 rounded-xl px-3 py-2">
                <SymbolView name="magnifyingglass" tintColor="#737373" size={18} />
                <TextInput
                  placeholder="Buscar por nombre (ej: Press de Banca)..."
                  placeholderTextColor="#737373"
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
              {filteredCatalog.map((ex) => {
                const isAlreadyAdded = selectedExercises.some(
                  (item) => item.exercise_id === ex.id
                );
                return (
                  <TouchableOpacity
                    key={ex.id}
                    onPress={() => handleAddExerciseFromModal(ex)}
                    activeOpacity={0.7}
                    className={`flex-row justify-between items-center p-4 mb-3 rounded-2xl border ${
                      isAlreadyAdded
                        ? "bg-ink-900/40 border-ink-800/60"
                        : "bg-ink-900 border-ink-800"
                    }`}
                  >
                    <View className="flex-1 pr-4">
                      <Text className="text-white font-bold text-sm mb-1">{ex.name}</Text>
                      <View className="flex-row items-center space-x-2">
                        <Text className="text-[10px] text-brand-400 font-bold uppercase">
                          {ex.body_part}
                        </Text>
                        <Text className="text-[10px] text-neutral-500">•</Text>
                        <Text className="text-[10px] text-neutral-400">{ex.equipment}</Text>
                      </View>
                    </View>

                    <View
                      className={`w-8 h-8 rounded-full justify-center items-center ${
                        isAlreadyAdded ? "bg-brand-500/20" : "bg-brand-500"
                      }`}
                    >
                      <SymbolView
                        name={isAlreadyAdded ? "checkmark" : "plus"}
                        tintColor={isAlreadyAdded ? "#27C8F5" : "#000000"}
                        size={16}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}
