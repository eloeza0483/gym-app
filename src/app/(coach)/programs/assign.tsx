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
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import {
  RoutineTemplate,
  StudentProgram,
  ProgramDay,
} from "@/interfaces/workout";
import { colors } from "@/theme/tokens";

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
            <Text className="text-base font-extrabold text-white">Asignar Programa</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text className="text-brand-500 text-sm font-bold">Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 }}
          >
            {/* Alumno destinatario + nombre del programa */}
            <View className="bg-ink-900 border border-ink-800 rounded-2xl p-4 mb-6">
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
            </View>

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
              <View className="bg-ink-900/50 border border-dashed border-ink-800 rounded-2xl p-8 items-center mb-6">
                <SymbolView name="list.bullet.rectangle" tintColor={colors.brand} size={40} />
                <Text className="text-white font-bold text-sm mt-3">Cola vacía</Text>
                <Text className="text-neutral-500 text-xs text-center mt-1 font-normal">
                  Agrega las rutinas que este alumno repetirá en orden.
                </Text>
              </View>
            ) : (
              queue.map((item, index) => (
                <View
                  key={item.key}
                  className="bg-ink-900 border border-ink-800 rounded-2xl p-4 mb-3 flex-row items-center"
                >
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

                  {/* Reordenar y eliminar */}
                  <View className="flex-row items-center">
                    <TouchableOpacity
                      onPress={() => handleMoveDay(index, "up")}
                      disabled={index === 0}
                      className="p-1 opacity-80"
                    >
                      <SymbolView
                        name="chevron.up"
                        tintColor={index === 0 ? colors.iconDisabled : colors.icon}
                        size={18}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleMoveDay(index, "down")}
                      disabled={index === queue.length - 1}
                      className="p-1 opacity-80"
                    >
                      <SymbolView
                        name="chevron.down"
                        tintColor={index === queue.length - 1 ? colors.iconDisabled : colors.icon}
                        size={18}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleRemoveDay(index)}
                      className="p-1 ml-1"
                    >
                      <SymbolView name="trash.fill" tintColor={colors.danger} size={18} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}

            {/* Botón para abrir el selector de plantillas */}
            <TouchableOpacity
              onPress={() => setIsModalVisible(true)}
              activeOpacity={0.8}
              className="bg-brand-500 py-4 rounded-2xl flex-row justify-center items-center gap-2 mt-2 shadow-lg shadow-brand-500/20"
            >
              <SymbolView name="plus.circle.fill" tintColor={colors.onBrand} size={20} />
              <Text className="text-ink-950 font-black text-sm uppercase tracking-wider">
                Agregar Rutina
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* MODAL: Selector de plantillas existentes */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View className="flex-1 bg-ink-950">
          <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
            <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
              <Text className="text-lg font-black text-white">Mis Plantillas</Text>
              <TouchableOpacity
                onPress={() => setIsModalVisible(false)}
                className="bg-ink-800 px-4 py-1.5 rounded-full"
              >
                <Text className="text-brand-400 font-bold text-xs">Listo</Text>
              </TouchableOpacity>
            </View>

            <View className="px-6 pt-4 pb-2">
              <View className="flex-row items-center bg-ink-900 border border-ink-800 rounded-xl px-3 py-2">
                <SymbolView name="magnifyingglass" tintColor={colors.iconMuted} size={18} />
                <TextInput
                  placeholder="Buscar plantilla..."
                  placeholderTextColor={colors.textPlaceholder}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  className="flex-1 text-white text-sm ml-2 font-medium"
                />
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40 }}
            >
              {templates.length === 0 ? (
                <View className="bg-ink-900/50 border border-dashed border-ink-800 rounded-2xl p-8 items-center mt-4">
                  <SymbolView name="doc.text" tintColor={colors.brand} size={40} />
                  <Text className="text-white font-bold text-sm mt-3">
                    Aún no tienes plantillas
                  </Text>
                  <Text className="text-neutral-500 text-xs text-center mt-1 font-normal">
                    Crea una rutina en la pestaña Plantillas para poder asignarla.
                  </Text>
                </View>
              ) : (
                filteredTemplates.map((template) => {
                  const timesInQueue = queue.filter(
                    (q) => q.template_id === template.id
                  ).length;
                  const exerciseCount = template.exercises?.length ?? 0;

                  return (
                    <TouchableOpacity
                      key={template.id}
                      onPress={() => handleAddTemplate(template)}
                      activeOpacity={0.7}
                      className="flex-row justify-between items-center p-4 mb-3 rounded-2xl border bg-ink-900 border-ink-800"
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
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}
