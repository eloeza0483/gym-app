import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import {
  RoutineTemplate,
  StudentProgram,
  ProgramDay,
} from "@/interfaces/workout";
import { colors } from "@/theme/tokens";
import {
  Button,
  Card,
  EmptyState,
  PressableScale,
  ReorderControls,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  SearchBar,
} from "@/components/ui";

// Cada entrada de la cola que el coach está armando. Se mantiene el nombre y el
// conteo de ejercicios en memoria para pintar la tarjeta sin volver a buscar la
// plantilla completa en cada render.
interface QueueItem {
  key: string; // Clave local de React (una misma plantilla puede repetirse en la cola)
  template_id: string;
  template_name: string;
  exercise_count: number;
}

export default function AssignProgramScreen() {
  const router = useRouter();
  const { studentId, studentName } = useLocalSearchParams<{
    studentId: string;
    studentName: string;
  }>();

  const [programName, setProgramName] = useState("");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [templates, setTemplates] = useState<RoutineTemplate[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Recarga las plantillas al ganar foco: el coach puede venir de crear una nueva.
  useFocusEffect(
    useCallback(() => {
      const stored = localStore.getObject<RoutineTemplate[]>("routine_templates");
      setTemplates(stored || []);
    }, [])
  );

  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) return templates;
    return templates.filter((t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [templates, searchQuery]);

  // 1. Agregar una plantilla al final de la cola.
  // A diferencia del creador de plantillas, aquí SÍ se permite repetir: un programa
  // real alterna las mismas rutinas (Push, Pull, Legs, Push, Pull, Legs...).
  const handleAddTemplate = (template: RoutineTemplate) => {
    setQueue((prev) => [
      ...prev,
      {
        key: `day-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        template_id: template.id,
        template_name: template.name,
        exercise_count: template.exercises?.length ?? 0,
      },
    ]);
  };

  // 2. Quitar un día de la cola
  const handleRemoveDay = (index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
  };

  // 3. Reordenar la cola (mover arriba / abajo)
  const handleMoveDay = (index: number, direction: "up" | "down") => {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === queue.length - 1)
    ) {
      return;
    }

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    setQueue((prev) => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[targetIndex];
      updated[targetIndex] = temp;
      return updated;
    });
  };

  // 4. Guardar el programa en MMKV
  const handleSave = () => {
    if (queue.length === 0) {
      alert("Agrega al menos una rutina al programa.");
      return;
    }

    const programId = `prog-${Date.now()}`;
    const newProgram: StudentProgram = {
      id: programId,
      student_id: studentId,
      professional_id: "coach-1",
      name: programName.trim() || `Programa de ${studentName}`,
      is_active: true,
      current_position: 1, // El alumno arranca en el primer día de la cola
      created_at: new Date().toISOString(),
    };

    // Solo puede haber un programa activo por alumno: al asignar uno nuevo se
    // desactivan los anteriores de ese mismo alumno (se conservan como historial).
    const existingPrograms =
      localStore.getObject<StudentProgram[]>("student_programs") || [];
    const updatedPrograms = existingPrograms.map((p) =>
      p.student_id === studentId ? { ...p, is_active: false } : p
    );

    const newDays: ProgramDay[] = queue.map((item, index) => ({
      id: `pday-${programId}-${index + 1}`,
      program_id: programId,
      template_id: item.template_id,
      day_position: index + 1,
    }));

    const existingDays = localStore.getObject<ProgramDay[]>("program_days") || [];

    localStore.set("student_programs", [...updatedPrograms, newProgram]);
    localStore.set("program_days", [...existingDays, ...newDays]);

    router.back();
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScreenHeader
          variant="stacked"
          title="Asignar Programa"
          left={{ label: "Cancelar", onPress: () => router.back() }}
          right={{ label: "Guardar", onPress: handleSave }}
        />

        <ScreenScrollView
          withinTabs={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 }}
        >
          {/* Alumno destinatario + nombre del programa */}
          <Card padding="sm" className="mb-6">
            <Text className="text-[10px] font-bold text-brand-500 uppercase tracking-widest mb-2">
              Alumno
            </Text>
            <View className="flex-row items-center mb-3 pb-3 border-b border-ink-800">
              <View className="w-9 h-9 rounded-full bg-brand-500/10 border border-brand-500/20 justify-center items-center mr-3">
                <SymbolView name="person.fill" tintColor={colors.brand} size={16} />
              </View>
              <Text className="text-white text-base font-bold flex-1" numberOfLines={1}>
                {studentName}
              </Text>
            </View>
            <TextInput
              placeholder={`Programa de ${studentName}`}
              placeholderTextColor={colors.textPlaceholder}
              value={programName}
              onChangeText={setProgramName}
              className="text-white text-base font-bold"
            />
          </Card>

          {/* Explicación del modelo de cola (evita que el coach lo confunda con días de la semana) */}
          <View className="flex-row items-start bg-ink-900/50 border border-ink-800/60 rounded-2xl p-3 mb-6">
            <SymbolView name="info.circle.fill" tintColor={colors.iconMuted} size={14} />
            <Text className="text-neutral-400 text-[11px] leading-relaxed flex-1 ml-2 font-normal">
              El alumno siempre abre{" "}
              <Text className="text-neutral-300 font-bold">la siguiente rutina</Text> de esta
              cola, sin importar el día de la semana. Si falta un día, no se rompe el programa.
            </Text>
          </View>

          {/* Cola de rutinas asignadas */}
          <View className="mb-4 flex-row justify-between items-center px-1">
            <Text className="text-sm font-black text-white uppercase tracking-wider">
              Cola de Rutinas ({queue.length})
            </Text>
          </View>

          {queue.length === 0 ? (
            <EmptyState
              icon="list.bullet.rectangle"
              title="Cola vacía"
              description="Agrega las rutinas que este alumno repetirá en orden."
              className="mb-6"
            />
          ) : (
            queue.map((item, index) => (
              <Card key={item.key} padding="sm" className="mb-3 flex-row items-center">
                {/* Posición en la cola */}
                <View className="w-11 h-11 rounded-xl bg-brand-500/10 border border-brand-500/20 justify-center items-center mr-3">
                  <Text className="text-[9px] font-bold text-brand-500/70 uppercase">Día</Text>
                  <Text className="text-sm font-black text-brand-400 leading-tight">
                    {index + 1}
                  </Text>
                </View>

                <View className="flex-1 pr-2">
                  <Text className="text-white font-bold text-sm" numberOfLines={1}>
                    {item.template_name}
                  </Text>
                  <Text className="text-neutral-500 text-[11px] mt-0.5 font-normal">
                    {item.exercise_count}{" "}
                    {item.exercise_count === 1 ? "ejercicio" : "ejercicios"}
                  </Text>
                </View>

                <ReorderControls
                  canMoveUp={index !== 0}
                  canMoveDown={index !== queue.length - 1}
                  onMoveUp={() => handleMoveDay(index, "up")}
                  onMoveDown={() => handleMoveDay(index, "down")}
                  onRemove={() => handleRemoveDay(index)}
                />
              </Card>
            ))
          )}

          {/* Botón para abrir el selector de plantillas */}
          <Button
            label="Agregar Rutina"
            icon="plus.circle.fill"
            onPress={() => setIsModalVisible(true)}
            className="mt-2"
          />
        </ScreenScrollView>
      </KeyboardAvoidingView>

      {/* MODAL: Selector de plantillas existentes */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <Screen>
          <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
            <Text className="text-lg font-black text-white">Mis Plantillas</Text>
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
            placeholder="Buscar plantilla..."
            className="mx-6 mt-4 mb-2"
          />

          <ScreenScrollView
            withinTabs={false}
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12 }}
          >
            {templates.length === 0 ? (
              <EmptyState
                icon="doc.text"
                title="Aún no tienes plantillas"
                description="Crea una rutina en la pestaña Plantillas para poder asignarla."
                className="mt-4"
              />
            ) : (
              filteredTemplates.map((template) => {
                const timesInQueue = queue.filter(
                  (q) => q.template_id === template.id
                ).length;
                const exerciseCount = template.exercises?.length ?? 0;

                return (
                  <Card
                    key={template.id}
                    padding="sm"
                    onPress={() => handleAddTemplate(template)}
                    className="mb-3 flex-row justify-between items-center"
                  >
                    <View className="flex-1 pr-4">
                      <Text className="text-white font-bold text-sm mb-1">
                        {template.name}
                      </Text>
                      <View className="flex-row items-center">
                        <Text className="text-[10px] text-brand-400 font-bold uppercase">
                          {exerciseCount}{" "}
                          {exerciseCount === 1 ? "ejercicio" : "ejercicios"}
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
                      <SymbolView name="plus" tintColor={colors.onBrand} size={16} />
                    </View>
                  </Card>
                );
              })
            )}
          </ScreenScrollView>
        </Screen>
      </Modal>
    </Screen>
  );
}
