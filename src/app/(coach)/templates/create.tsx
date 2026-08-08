import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { RoutineTemplate, TemplateExercise, SetType } from "@/interfaces/workout";
import * as templateBuilder from "@/utils/templateBuilder";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import {
  Button,
  Card,
  EmptyState,
  PressableScale,
  ReorderControls,
  Screen,
  ScreenHeader,
  ScreenScrollView,
} from "@/components/ui";

// Borrador compartido con la ruta `templates/exercise-picker` (sheet). Se
// escribe aquí antes de navegar al sheet y se relee al recuperar el foco —
// ver HISTORY.md § Módulo de Plantillas (Paso 16) para el porqué de este
// canal en vez de un callback, que expo-router no ofrece entre rutas.
const DRAFT_KEY = "template_draft_exercises";

export default function CreateTemplateScreen() {
  const accent = useAccentTheme();
  const router = useRouter();

  // Estados del formulario principal
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  // Lazy initializer: limpia el borrador exactamente una vez al montar, antes
  // de que el `useFocusEffect` de abajo pueda leerlo — evita depender del
  // orden entre `useEffect` y `useFocusEffect` para no arrastrar restos de
  // una sesión de "Nueva Plantilla" abandonada anteriormente.
  const [selectedExercises, setSelectedExercises] = useState<TemplateExercise[]>(() => {
    localStore.set(DRAFT_KEY, []);
    return [];
  });

  // Recoge lo agregado en el sheet al volver — tanto por "Listo" como por
  // arrastrar el sheet hacia abajo (ambos disparan el mismo evento de foco).
  useFocusEffect(
    useCallback(() => {
      const draft = localStore.getObject<TemplateExercise[]>(DRAFT_KEY);
      if (draft) setSelectedExercises(draft);
    }, [])
  );

  const handleOpenExercisePicker = () => {
    localStore.set(DRAFT_KEY, selectedExercises);
    router.push("/(coach)/templates/exercise-picker");
  };

  // Handlers de edición — delegan a la lógica pura en `src/utils/templateBuilder.ts`
  // (probada por unit tests, ver `templateBuilder.test.ts`).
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
                  <SymbolView name="plus" tintColor={accent.brand} size={14} />
                  <Text className="text-brand-400 font-extrabold text-xs">Añadir Serie</Text>
                </PressableScale>
              </Card>
            ))
          )}

          {/* Botón Principal para abrir el sheet de Ejercicios */}
          <Button
            label="Agregar Ejercicios"
            icon="plus.circle.fill"
            onPress={handleOpenExercisePicker}
            className="mt-2"
          />
        </ScreenScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
