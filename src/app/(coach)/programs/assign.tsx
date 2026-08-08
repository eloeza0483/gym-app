import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { StudentProgram, ProgramDay, RoutineTemplate } from "@/interfaces/workout";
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
  SwipeableRow,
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

// Borrador compartido con la ruta `programs/template-picker` (sheet). Mismo
// canal MMKV que `template_draft_exercises` en `templates/create.tsx` — ver
// HISTORY.md § Asignación de Programa (Paso 16).
const DRAFT_KEY = "program_draft_queue";

export default function AssignProgramScreen() {
  const accent = useAccentTheme();
  const router = useRouter();
  const { studentId, studentName } = useLocalSearchParams<{
    studentId: string;
    studentName: string;
  }>();

  // Precarga la cola actual del alumno (si ya tiene un programa activo) para
  // que "cambiar programa" parta de lo que ya tiene, no de cero. `handleSave`
  // siempre crea un `StudentProgram` nuevo y desactiva este — no lo edita —
  // así que esto es solo semilla de UI, no una edición in-place.
  const existingProgram = (
    localStore.getObject<StudentProgram[]>("student_programs") || []
  ).find((p) => p.student_id === studentId && p.is_active);

  const [programName, setProgramName] = useState(existingProgram?.name ?? "");

  // Lazy initializer: siembra el borrador con la cola existente (si hay) y lo
  // limpia exactamente una vez al montar (ver el mismo razonamiento en
  // `templates/create.tsx`).
  const [queue, setQueue] = useState<QueueItem[]>(() => {
    let initialQueue: QueueItem[] = [];

    if (existingProgram) {
      const templates =
        localStore.getObject<RoutineTemplate[]>("routine_templates") || [];
      const days = (
        localStore.getObject<ProgramDay[]>("program_days") || []
      )
        .filter((d) => d.program_id === existingProgram.id)
        .sort((a, b) => a.day_position - b.day_position);

      initialQueue = days.map((day) => {
        const template = templates.find((t) => t.id === day.template_id);
        return {
          key: day.id,
          template_id: day.template_id,
          template_name: template?.name ?? "Plantilla eliminada",
          exercise_count: template?.exercises?.length ?? 0,
        };
      });
    }

    localStore.set(DRAFT_KEY, initialQueue);
    return initialQueue;
  });

  // Qué día de la cola ACTUAL le toca al alumno ahora mismo (mismo cálculo
  // circular que `home.tsx`), para pintarle un indicador al coach mientras
  // edita — no se recalcula tras abrir: si el coach reordena o borra ese día,
  // el indicador simplemente deja de encontrar coincidencia y desaparece.
  const [currentDayId] = useState<string | null>(() => {
    if (!existingProgram) return null;

    const days = (
      localStore.getObject<ProgramDay[]>("program_days") || []
    )
      .filter((d) => d.program_id === existingProgram.id)
      .sort((a, b) => a.day_position - b.day_position);

    if (days.length === 0) return null;

    const normalizedIndex =
      (((existingProgram.current_position - 1) % days.length) + days.length) %
      days.length;

    return days[normalizedIndex].id;
  });

  // Recoge lo agregado en el sheet al volver — tanto por "Listo" como por
  // arrastrar el sheet hacia abajo.
  useFocusEffect(
    useCallback(() => {
      const draft = localStore.getObject<QueueItem[]>(DRAFT_KEY);
      if (draft) setQueue(draft);
    }, [])
  );

  const handleOpenTemplatePicker = () => {
    localStore.set(DRAFT_KEY, queue);
    router.push("/(coach)/programs/template-picker");
  };

  // 2. Quitar un día de la cola
  const handleRemoveDay = (index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
  };

  // 2b. Vaciar la cola completa de un tiro — para cuando el coach quiere
  // reemplazar un programa largo (ej. 7 días) en vez de quitar día por día.
  const handleClearQueue = () => {
    Alert.alert(
      "Vaciar cola",
      `Se ${queue.length === 1 ? "quitará 1 rutina" : `quitarán las ${queue.length} rutinas`} de la cola. Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Vaciar", style: "destructive", onPress: () => setQueue([]) },
      ]
    );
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
                <SymbolView name="person.fill" tintColor={accent.brand} size={16} />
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
            {queue.length > 0 ? (
              <PressableScale
                onPress={handleClearQueue}
                haptic="light"
                accessibilityRole="button"
                className="py-2 px-1 -my-2"
              >
                <Text className="text-red-400 text-xs font-bold">Vaciar</Text>
              </PressableScale>
            ) : null}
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
              <SwipeableRow
                key={item.key}
                actionLabel="Quitar"
                actionIcon="trash.fill"
                tone="danger"
                onAction={() => handleRemoveDay(index)}
              >
                <Card padding="sm" className="mb-3 flex-row items-center">
                  {/* Posición en la cola */}
                  <View className="w-11 h-11 rounded-xl bg-brand-500/10 border border-brand-500/20 justify-center items-center mr-3">
                    <Text className="text-[9px] font-bold text-brand-500/70 uppercase">Día</Text>
                    <Text className="text-sm font-black text-brand-400 leading-tight">
                      {index + 1}
                    </Text>
                  </View>

                  <View className="flex-1 pr-2">
                    <View className="flex-row items-center">
                      {item.key === currentDayId ? (
                        <SymbolView
                          name="mappin.circle.fill"
                          tintColor={accent.brand}
                          size={13}
                          style={{ marginRight: 4 }}
                        />
                      ) : null}
                      <Text className="text-white font-bold text-sm flex-1" numberOfLines={1}>
                        {item.template_name}
                      </Text>
                    </View>
                    <Text className="text-neutral-500 text-[11px] mt-0.5 font-normal">
                      {item.exercise_count}{" "}
                      {item.exercise_count === 1 ? "ejercicio" : "ejercicios"}
                    </Text>
                  </View>

                  {/* `ReorderControls` se deja intacto — reordenar no tiene
                      equivalente en swipe, y el trash de acá coexiste con el
                      "Quitar" del swipe a propósito (mismo componente que usa
                      `templates/create.tsx`, fuera del alcance del Paso 16). */}
                  <ReorderControls
                    canMoveUp={index !== 0}
                    canMoveDown={index !== queue.length - 1}
                    onMoveUp={() => handleMoveDay(index, "up")}
                    onMoveDown={() => handleMoveDay(index, "down")}
                    onRemove={() => handleRemoveDay(index)}
                  />
                </Card>
              </SwipeableRow>
            ))
          )}

          {/* Botón para abrir el sheet de plantillas */}
          <Button
            label="Agregar Rutina"
            icon="plus.circle.fill"
            onPress={handleOpenTemplatePicker}
            className="mt-2"
          />
        </ScreenScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
