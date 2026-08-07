import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import {
  Exercise,
  RoutineTemplate,
  TemplateExercise,
  SetType,
} from "@/interfaces/workout";
import * as templateBuilder from "@/utils/templateBuilder";
import { colors } from "@/theme/tokens";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  PressableScale,
  ReorderControls,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SearchBar,
} from "@/components/ui";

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

  // Categorías de filtro. Mismo array que `exercises/library.tsx` del Alumno —
  // duplicado a propósito, es una lista chica y estable, no vale la pena una
  // constante compartida entre Coach y Alumno.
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

  // Handlers de edición — delegan a la lógica pura en `src/utils/templateBuilder.ts`
  // (probada por unit tests, ver `templateBuilder.test.ts`).
  const handleAddExerciseFromModal = (exercise: Exercise) => {
    setSelectedExercises((prev) => templateBuilder.addExerciseFromCatalog(prev, exercise));
  };

  const handleRemoveExercise = (index: number) => {
    setSelectedExercises((prev) => templateBuilder.removeExercise(prev, index));
  };

  const handleMoveExercise = (index: number, direction: "up" | "down") => {
    setSelectedExercises((prev) => templateBuilder.moveExercise(prev, index, direction));
  };

  const handleAddSet = (exerciseIndex: number) => {
    setSelectedExercises((prev) => templateBuilder.addSet(prev, exerciseIndex));
  };

  const handleRemoveSet = (exerciseIndex: number, setIndex: number) => {
    setSelectedExercises((prev) => templateBuilder.removeSet(prev, exerciseIndex, setIndex));
  };

  const handleCycleSetType = (exerciseIndex: number, setIndex: number) => {
    setSelectedExercises((prev) => templateBuilder.cycleSetType(prev, exerciseIndex, setIndex));
  };

  const handleUpdateSetField = (
    exerciseIndex: number,
    setIndex: number,
    field: "target_reps" | "target_rpe",
    value: string
  ) => {
    setSelectedExercises((prev) =>
      templateBuilder.updateSetField(prev, exerciseIndex, setIndex, field, value)
    );
  };

  const handleToggleSuperset = (exerciseIndex: number) => {
    setSelectedExercises((prev) => templateBuilder.toggleSuperset(prev, exerciseIndex));
  };

  const handleUpdateRestSeconds = (exerciseIndex: number, value: string) => {
    setSelectedExercises((prev) => templateBuilder.updateRestSeconds(prev, exerciseIndex, value));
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
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScreenHeader
          variant="stacked"
          title="Nueva Plantilla"
          left={{ label: "Cancelar", onPress: () => router.back() }}
          right={{ label: "Guardar", onPress: handleSave }}
        />

        <ScreenScrollView
          withinTabs={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 }}
        >
          {/* Formulario de información de rutina */}
          <Card padding="sm" className="mb-6">
            <Text className="text-[10px] font-bold text-brand-500 uppercase tracking-widest mb-2">
              Información Básica
            </Text>
            <TextInput
              placeholder="Nombre de la Rutina (ej: Torso Enfoque Fuerza)"
              placeholderTextColor={colors.textPlaceholder}
              value={name}
              onChangeText={setName}
              className="text-white text-base font-bold pb-3 border-b border-ink-800"
            />
            <TextInput
              placeholder="Descripción o notas (opcional)"
              placeholderTextColor={colors.textPlaceholder}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
              className="text-neutral-400 text-xs mt-3 h-12 leading-relaxed"
            />
          </Card>

          {/* Listado de Ejercicios Agregados */}
          <View className="mb-4 flex-row justify-between items-center px-1">
            <Text className="text-sm font-black text-white uppercase tracking-wider">
              Ejercicios ({selectedExercises.length})
            </Text>
          </View>

          {selectedExercises.length === 0 ? (
            <EmptyState
              icon="plus.circle.fill"
              title="Sin ejercicios agregados"
              description={'Toca el botón "+ Agregar Ejercicios" para abrir el buscador.'}
              className="mb-6"
            />
          ) : (
            selectedExercises.map((exItem, exIdx) => (
              <Card key={exItem.id} padding="sm" className="mb-4">
                {/* Fila Superior: Nombre del Ejercicio + Controles de Ordenamiento */}
                <View className="flex-row justify-between items-center mb-3">
                  <View className="flex-1 flex-row items-center">
                    <Text className="text-brand-500 font-extrabold text-sm mr-2">
                      #{exItem.order_position}
                    </Text>
                    <Text className="text-white font-bold text-base flex-1" numberOfLines={1}>
                      {exItem.name}
                    </Text>

                    {/* Badge de Superserie */}
                    <PressableScale
                      onPress={() => handleToggleSuperset(exIdx)}
                      accessibilityRole="button"
                      haptic="selection"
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
                    </PressableScale>
                  </View>

                  <ReorderControls
                    className="gap-1 ml-2"
                    canMoveUp={exIdx !== 0}
                    canMoveDown={exIdx !== selectedExercises.length - 1}
                    onMoveUp={() => handleMoveExercise(exIdx, "up")}
                    onMoveDown={() => handleMoveExercise(exIdx, "down")}
                    onRemove={() => handleRemoveExercise(exIdx)}
                  />
                </View>

                {/* Descanso planeado entre series */}
                <View className="flex-row items-center justify-between py-2 px-1 mb-1">
                  <View className="flex-row items-center">
                    <SymbolView name="timer" tintColor={colors.iconMuted} size={13} />
                    <Text className="text-[11px] font-bold text-neutral-500 ml-1.5">
                      Descanso (seg)
                    </Text>
                  </View>
                  <TextInput
                    value={exItem.rest_seconds !== undefined ? String(exItem.rest_seconds) : ""}
                    onChangeText={(val) => handleUpdateRestSeconds(exIdx, val)}
                    placeholder="90"
                    placeholderTextColor={colors.textPlaceholderDim}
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
                      <PressableScale
                        onPress={() => handleCycleSetType(exIdx, setIdx)}
                        accessibilityRole="button"
                        haptic="selection"
                        className={`w-12 py-1 rounded-md items-center justify-center ${badge.bg}`}
                      >
                        <Text className={`text-xs font-black ${badge.text}`}>
                          {badge.label}
                        </Text>
                      </PressableScale>

                      {/* Input de Repeticiones Objetivo */}
                      <View className="flex-1 px-2">
                        <TextInput
                          value={set.target_reps}
                          onChangeText={(val) =>
                            handleUpdateSetField(exIdx, setIdx, "target_reps", val)
                          }
                          placeholder="10-12"
                          placeholderTextColor={colors.textPlaceholderDim}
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
                          placeholderTextColor={colors.textPlaceholderDim}
                          keyboardType="numeric"
                          className="bg-ink-900 text-white text-xs font-bold text-center py-1.5 rounded-lg border border-ink-800"
                        />
                      </View>

                      {/* Botón Eliminar Serie */}
                      <PressableScale
                        onPress={() => handleRemoveSet(exIdx, setIdx)}
                        accessibilityRole="button"
                        className="w-8 items-center justify-center py-1"
                      >
                        <SymbolView name="xmark" tintColor={colors.iconMuted} size={14} />
                      </PressableScale>
                    </View>
                  );
                })}

                {/* Botón Agregar Serie */}
                <PressableScale
                  onPress={() => handleAddSet(exIdx)}
                  accessibilityRole="button"
                  haptic="light"
                  className="mt-3 bg-ink-800/80 py-2 rounded-xl flex-row justify-center items-center gap-2 border border-ink-700/50"
                >
                  <SymbolView name="plus" tintColor={colors.brand} size={14} />
                  <Text className="text-brand-400 font-extrabold text-xs">Añadir Serie</Text>
                </PressableScale>
              </Card>
            ))
          )}

          {/* Botón Principal para abrir Modal de Ejercicios */}
          <Button
            label="Agregar Ejercicios"
            icon="plus.circle.fill"
            onPress={() => setIsModalVisible(true)}
            className="mt-2"
          />
        </ScreenScrollView>
      </KeyboardAvoidingView>

      {/* MODAL DESPLEGABLE: Buscador de Ejercicios */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <Screen>
          {/* Header del Modal */}
          <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
            <Text className="text-lg font-black text-white">Catálogo de Ejercicios</Text>
            <PressableScale
              onPress={() => setIsModalVisible(false)}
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

          {/* Chips de Categorías */}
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

          {/* Lista de Resultados del Catálogo */}
          <ScreenScrollView
            withinTabs={false}
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12 }}
          >
            {filteredCatalog.map((ex) => {
              // El fondo/borde "ya agregado" que tenía la versión anterior
              // (bg-ink-900/40, border-ink-800/60) pisaría las clases propias
              // de `Card` sobre la misma propiedad — el orden de NativeWind en
              // ese caso no es controlable (ver PressableScale). El check vs.
              // "+" del ícono ya comunica el estado; se dejó de duplicarlo en
              // el fondo de la tarjeta.
              const isAlreadyAdded = selectedExercises.some(
                (item) => item.exercise_id === ex.id
              );
              return (
                <Card
                  key={ex.id}
                  padding="sm"
                  onPress={() => handleAddExerciseFromModal(ex)}
                  className="mb-3 flex-row justify-between items-center"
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

                  <View
                    className={`w-8 h-8 rounded-full justify-center items-center ${
                      isAlreadyAdded ? "bg-brand-500/20" : "bg-brand-500"
                    }`}
                  >
                    <SymbolView
                      name={isAlreadyAdded ? "checkmark" : "plus"}
                      tintColor={isAlreadyAdded ? colors.brand : colors.onBrand}
                      size={16}
                    />
                  </View>
                </Card>
              );
            })}
          </ScreenScrollView>
        </Screen>
      </Modal>
    </Screen>
  );
}
