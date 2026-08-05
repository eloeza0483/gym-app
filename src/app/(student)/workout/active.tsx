import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import {
  RoutineTemplate,
  SessionSet,
  TrackingType,
  WorkoutSession,
} from "@/interfaces/workout";
import {
  WorkoutExerciseGroup,
  addSessionSet,
  deleteSessionSet,
  discardWorkoutSession,
  finishWorkoutSession,
  getPreviousPerformanceForExercise,
  loadWorkoutData,
  updateSessionSet,
} from "@/utils/workoutSession";

const DEFAULT_REST_SECONDS = 60;
const REST_PRESETS = [30, 60, 90, 120];

function formatMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Borrador local por serie: se edita en cada tecla, pero solo se persiste en
// MMKV al perder el foco o al marcar la serie como completada.
interface SetDraft {
  weight: string;
  reps: string;
  duration: string;
  distance: string;
  assist: string;
}

function draftFromSet(set: SessionSet): SetDraft {
  return {
    weight: set.actual_weight !== undefined ? String(set.actual_weight) : "",
    reps: set.actual_reps !== undefined ? String(set.actual_reps) : "",
    duration:
      set.actual_duration_seconds !== undefined
        ? String(set.actual_duration_seconds)
        : "",
    distance:
      set.actual_distance_meters !== undefined
        ? String(set.actual_distance_meters)
        : "",
    assist: set.assist_weight !== undefined ? String(set.assist_weight) : "",
  };
}

// Qué inputs mostrar según el tipo de tracking del ejercicio.
interface TrackingField {
  key: keyof SetDraft;
  placeholder: string;
  header: string;
}

const TRACKING_FIELDS: Record<TrackingType, TrackingField[]> = {
  weight_reps: [
    { key: "weight", placeholder: "kg", header: "KG" },
    { key: "reps", placeholder: "reps", header: "REPS" },
  ],
  bodyweight_assisted: [
    { key: "assist", placeholder: "+/-kg", header: "ASIST." },
    { key: "reps", placeholder: "reps", header: "REPS" },
  ],
  duration: [{ key: "duration", placeholder: "seg", header: "SEG" }],
  distance: [{ key: "distance", placeholder: "m", header: "M" }],
};

function formatPreviousSet(
  set: SessionSet | undefined,
  trackingType: TrackingType
): string {
  if (!set) return "-";
  switch (trackingType) {
    case "weight_reps":
      if (set.actual_weight == null && set.actual_reps == null) return "-";
      return `${set.actual_weight ?? "-"}kg×${set.actual_reps ?? "-"}`;
    case "bodyweight_assisted":
      if (set.assist_weight == null && set.actual_reps == null) return "-";
      return `${set.assist_weight ?? "-"}kg×${set.actual_reps ?? "-"}`;
    case "duration":
      return set.actual_duration_seconds != null
        ? `${set.actual_duration_seconds}s`
        : "-";
    case "distance":
      return set.actual_distance_meters != null
        ? `${set.actual_distance_meters}m`
        : "-";
  }
}

interface Step {
  group: WorkoutExerciseGroup;
  set: SessionSet;
}

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();

  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [groups, setGroups] = useState<WorkoutExerciseGroup[]>([]);
  const [drafts, setDrafts] = useState<Record<string, SetDraft>>({});
  const [restSecondsByExercise, setRestSecondsByExercise] = useState<
    Record<string, number>
  >({});
  const [previousByExercise, setPreviousByExercise] = useState<
    Record<string, SessionSet[] | undefined>
  >({});
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [restOverrideSeconds, setRestOverrideSeconds] = useState<number | null>(null);
  const [isRestPickerVisible, setIsRestPickerVisible] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());

  // El puntero a la serie actual es un id, nunca un índice — así ninguna
  // mutación (borrar/agregar) puede dejarlo apuntando a algo que ya no existe.
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const steps: Step[] = useMemo(
    () => groups.flatMap((g) => g.sets.map((set) => ({ group: g, set }))),
    [groups]
  );
  const currentStepIndex = steps.findIndex((s) => s.set.id === currentStepId);
  const currentStep = currentStepIndex >= 0 ? steps[currentStepIndex] : undefined;

  // Carga inicial: sesión + ejercicios + series, el mapa de rest_seconds
  // planeado (vive en la plantilla original, no en la sesión), el desempeño
  // anterior por ejercicio, y qué serie arranca como "actual" (la primera
  // sin completar, o la primera de todas si ya está todo hecho).
  useEffect(() => {
    if (!sessionId) return;
    const { session: loadedSession, groups: loadedGroups } = loadWorkoutData(sessionId);
    if (!loadedSession) {
      router.back();
      return;
    }

    setSession(loadedSession);
    setGroups(loadedGroups);

    const flatSteps: Step[] = loadedGroups.flatMap((g) =>
      g.sets.map((set) => ({ group: g, set }))
    );
    const firstIncomplete = flatSteps.find((s) => !s.set.is_completed);
    setCurrentStepId(firstIncomplete?.set.id ?? flatSteps[0]?.set.id ?? null);

    const initialDrafts: Record<string, SetDraft> = {};
    const prevMap: Record<string, SessionSet[] | undefined> = {};
    loadedGroups.forEach((g) => {
      g.sets.forEach((s) => {
        initialDrafts[s.id] = draftFromSet(s);
      });
      if (!(g.sessionExercise.exercise_id in prevMap)) {
        prevMap[g.sessionExercise.exercise_id] = getPreviousPerformanceForExercise(
          loadedSession.student_id,
          g.sessionExercise.exercise_id
        );
      }
    });
    setDrafts(initialDrafts);
    setPreviousByExercise(prevMap);

    if (loadedSession.template_id) {
      const templates =
        localStore.getObject<RoutineTemplate[]>("routine_templates") || [];
      const template = templates.find((t) => t.id === loadedSession.template_id);
      const restMap: Record<string, number> = {};
      (template?.exercises ?? []).forEach((te) => {
        if (te.rest_seconds) restMap[te.exercise_id] = te.rest_seconds;
      });
      setRestSecondsByExercise(restMap);
    }
  }, [sessionId]);

  // Un solo intervalo alimenta el tiempo transcurrido y la cuenta regresiva
  // de descanso, ambos derivados de timestamps (no contadores que se
  // desincronicen si la app pasa a segundo plano).
  useEffect(() => {
    intervalRef.current = setInterval(() => setNowTick(Date.now()), 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const elapsedSeconds = session
    ? (nowTick - new Date(session.started_at).getTime()) / 1000
    : 0;
  const restRemainingSeconds = restEndsAt
    ? Math.max(0, (restEndsAt - nowTick) / 1000)
    : 0;

  const exerciseFor = useCallback((exerciseId: string) => {
    return EXERCISES_CATALOG.find((e) => e.id === exerciseId);
  }, []);

  const trackingTypeFor = useCallback(
    (exerciseId: string): TrackingType => exerciseFor(exerciseId)?.tracking_type ?? "weight_reps",
    [exerciseFor]
  );

  const exerciseNameFor = useCallback(
    (exerciseId: string): string => exerciseFor(exerciseId)?.name ?? "Ejercicio",
    [exerciseFor]
  );

  const exerciseImageFor = useCallback(
    (exerciseId: string): string | undefined => {
      const ex = exerciseFor(exerciseId);
      return ex?.image_url ?? ex?.gif_url;
    },
    [exerciseFor]
  );

  // Duración / Volumen / Series — barra de stats en vivo. El volumen excluye
  // series de calentamiento, mismo criterio que ya usa el esquema para
  // excluirlas del cálculo de récords personales.
  const stats = useMemo(() => {
    let volume = 0;
    let completedSets = 0;
    let totalSets = 0;
    groups.forEach((g) => {
      const trackingType = trackingTypeFor(g.sessionExercise.exercise_id);
      g.sets.forEach((s) => {
        totalSets += 1;
        if (s.is_completed) completedSets += 1;
        if (
          s.is_completed &&
          trackingType === "weight_reps" &&
          s.set_type !== "warmup"
        ) {
          volume += (s.actual_weight ?? 0) * (s.actual_reps ?? 0);
        }
      });
    });
    return { volume, completedSets, totalSets };
  }, [groups, trackingTypeFor]);

  // Próximo ejercicio distinto al actual, para la miniatura "Siguiente".
  const nextExerciseId = useMemo(() => {
    if (currentStepIndex < 0) return null;
    const currentExerciseId = steps[currentStepIndex].group.sessionExercise.exercise_id;
    for (let i = currentStepIndex + 1; i < steps.length; i++) {
      if (steps[i].group.sessionExercise.exercise_id !== currentExerciseId) {
        return steps[i].group.sessionExercise.exercise_id;
      }
    }
    return null;
  }, [steps, currentStepIndex]);

  const handleDraftChange = (setId: string, field: keyof SetDraft, value: string) => {
    setDrafts((prev) => ({ ...prev, [setId]: { ...prev[setId], [field]: value } }));
  };

  const persistSet = (
    group: WorkoutExerciseGroup,
    set: SessionSet,
    overrides: Partial<SessionSet>
  ) => {
    const updated: SessionSet = { ...set, ...overrides };
    updateSessionSet(updated);
    setGroups((prev) =>
      prev.map((g) =>
        g.sessionExercise.id !== group.sessionExercise.id
          ? g
          : { ...g, sets: g.sets.map((s) => (s.id === set.id ? updated : s)) }
      )
    );
  };

  const parsedOverridesFromDraft = (setId: string): Partial<SessionSet> => {
    const draft = drafts[setId];
    if (!draft) return {};
    const toNum = (v: string) => (v.trim() === "" ? undefined : Number(v));
    return {
      actual_weight: toNum(draft.weight),
      actual_reps: toNum(draft.reps),
      actual_duration_seconds: toNum(draft.duration),
      actual_distance_meters: toNum(draft.distance),
      assist_weight: toNum(draft.assist),
    };
  };

  const handleBlur = (group: WorkoutExerciseGroup, set: SessionSet) => {
    persistSet(group, set, parsedOverridesFromDraft(set.id));
  };

  const handleStartRest = (group: WorkoutExerciseGroup) => {
    const restSeconds =
      restOverrideSeconds ??
      restSecondsByExercise[group.sessionExercise.exercise_id] ??
      DEFAULT_REST_SECONDS;
    setRestEndsAt(Date.now() + restSeconds * 1000);
  };

  const handleToggleComplete = (group: WorkoutExerciseGroup, set: SessionSet) => {
    const willComplete = !set.is_completed;
    persistSet(group, set, {
      ...parsedOverridesFromDraft(set.id),
      is_completed: willComplete,
    });

    if (willComplete) {
      const restSeconds =
        restOverrideSeconds ?? restSecondsByExercise[group.sessionExercise.exercise_id];
      if (restSeconds) setRestEndsAt(Date.now() + restSeconds * 1000);

      const nextStep = steps[currentStepIndex + 1];
      if (nextStep) setCurrentStepId(nextStep.set.id);
    }
  };

  const handleAddSet = (group: WorkoutExerciseGroup) => {
    const newSet = addSessionSet(group.sessionExercise.id);
    setGroups((prev) =>
      prev.map((g) =>
        g.sessionExercise.id === group.sessionExercise.id
          ? { ...g, sets: [...g.sets, newSet] }
          : g
      )
    );
    setDrafts((prev) => ({ ...prev, [newSet.id]: draftFromSet(newSet) }));
  };

  const handleDeleteSet = (group: WorkoutExerciseGroup, set: SessionSet) => {
    const oldIndex = steps.findIndex((s) => s.set.id === set.id);
    deleteSessionSet(set.id);

    setGroups((prev) => {
      const next = prev
        .map((g) =>
          g.sessionExercise.id === group.sessionExercise.id
            ? { ...g, sets: g.sets.filter((s) => s.id !== set.id) }
            : g
        )
        .filter((g) => g.sets.length > 0);

      if (set.id === currentStepId) {
        const newSteps = next.flatMap((g) => g.sets.map((s) => ({ group: g, set: s })));
        const fallback =
          newSteps[oldIndex] ?? newSteps[oldIndex - 1] ?? newSteps[newSteps.length - 1];
        setCurrentStepId(fallback ? fallback.set.id : null);
      }

      return next;
    });

    setDrafts((prev) => {
      const next = { ...prev };
      delete next[set.id];
      return next;
    });
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) setCurrentStepId(steps[currentStepIndex - 1].set.id);
  };

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepId(steps[currentStepIndex + 1].set.id);
    }
  };

  const handleFinish = () => {
    const hasIncomplete = groups.some((g) => g.sets.some((s) => !s.is_completed));

    const doFinish = () => {
      if (!sessionId) return;
      finishWorkoutSession(sessionId);
      router.back();
    };

    if (hasIncomplete) {
      Alert.alert(
        "Series sin marcar",
        "Tienes series sin marcar como completadas. ¿Terminar de todas formas?",
        [
          { text: "Seguir entrenando", style: "cancel" },
          { text: "Terminar", style: "destructive", onPress: doFinish },
        ]
      );
    } else {
      doFinish();
    }
  };

  const handleDiscard = () => {
    Alert.alert(
      "Descartar entrenamiento",
      "Se perderá todo el progreso registrado en esta sesión. Esta acción no se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Descartar",
          style: "destructive",
          onPress: () => {
            if (!sessionId) return;
            discardWorkoutSession(sessionId);
            router.back();
          },
        },
      ]
    );
  };

  const currentGroup = currentStep?.group;
  const currentSet = currentStep?.set;
  const currentExerciseId = currentGroup?.sessionExercise.exercise_id;
  const currentTrackingType = currentExerciseId
    ? trackingTypeFor(currentExerciseId)
    : "weight_reps";
  const currentDraft = currentSet ? drafts[currentSet.id] ?? draftFromSet(currentSet) : null;
  const currentPrevious =
    currentExerciseId && currentSet
      ? previousByExercise[currentExerciseId]?.find(
          (p) => p.set_number === currentSet.set_number
        ) ?? previousByExercise[currentExerciseId]?.[0]
      : undefined;
  const positionInExercise = currentGroup && currentSet
    ? currentGroup.sets.findIndex((s) => s.id === currentSet.id) + 1
    : 0;
  const totalInExercise = currentGroup?.sets.length ?? 0;

  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          {/* Cabecera */}
          <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
            <TouchableOpacity onPress={() => router.back()}>
              <Text className="text-neutral-400 text-sm font-semibold">Salir</Text>
            </TouchableOpacity>
            <Text className="text-base font-extrabold text-white" numberOfLines={1}>
              {session?.name ?? ""}
            </Text>
            <TouchableOpacity onPress={() => setIsRestPickerVisible(true)}>
              <SymbolView
                name="timer"
                tintColor={restOverrideSeconds ? "#27C8F5" : "#a3a3a3"}
                size={20}
              />
            </TouchableOpacity>
          </View>

          {/* Barra de stats en vivo */}
          <View className="flex-row py-3 border-b border-ink-900">
            <View className="flex-1 items-center">
              <Text className="text-neutral-500 text-[10px] font-bold uppercase">
                Duración
              </Text>
              <Text className="text-white text-sm font-black mt-0.5">
                {formatMMSS(elapsedSeconds)}
              </Text>
            </View>
            <View className="flex-1 items-center border-l border-ink-900">
              <Text className="text-neutral-500 text-[10px] font-bold uppercase">
                Volumen
              </Text>
              <Text className="text-white text-sm font-black mt-0.5">
                {stats.volume} kg
              </Text>
            </View>
            <View className="flex-1 items-center border-l border-ink-900">
              <Text className="text-neutral-500 text-[10px] font-bold uppercase">
                Series
              </Text>
              <Text className="text-white text-sm font-black mt-0.5">
                {stats.completedSets}/{stats.totalSets}
              </Text>
            </View>
          </View>

          {/* Banner de descanso */}
          {restRemainingSeconds > 0 && (
            <View className="mx-5 mt-3 bg-brand-500/10 border border-brand-500/20 rounded-2xl p-3 flex-row items-center justify-between">
              <View className="flex-row items-center">
                <SymbolView name="timer" tintColor="#27C8F5" size={18} />
                <Text className="text-brand-500 font-bold text-sm ml-2">
                  Descanso: {formatMMSS(restRemainingSeconds)}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setRestEndsAt(null)}>
                <Text className="text-neutral-400 text-xs font-bold">Saltar</Text>
              </TouchableOpacity>
            </View>
          )}

          {!currentStep || !currentGroup || !currentSet || !currentDraft ? (
            <View className="flex-1 items-center justify-center px-6">
              <SymbolView
                name="figure.strengthtraining.traditional"
                tintColor="#27C8F5"
                size={40}
              />
              <Text className="text-white font-bold text-base mt-4 text-center">
                Sin series en este entrenamiento
              </Text>
              <Text className="text-neutral-500 text-xs text-center mt-2 max-w-[260px]">
                Esta rutina no tiene series cargadas. Consulta a tu coach.
              </Text>
            </View>
          ) : (
            <View className="flex-1 px-5 pt-3 pb-1">
              {/* Miniatura del siguiente ejercicio */}
              {nextExerciseId && (
                <View className="flex-row items-center justify-end mb-2">
                  <Text className="text-neutral-500 text-[10px] font-bold uppercase mr-2">
                    Siguiente
                  </Text>
                  <View className="flex-row items-center bg-ink-900 border border-ink-800 rounded-full pl-1 pr-3 py-1">
                    <View className="w-6 h-6 rounded-full bg-ink-800 items-center justify-center overflow-hidden">
                      {exerciseImageFor(nextExerciseId) ? (
                        <Image
                          source={{ uri: exerciseImageFor(nextExerciseId) }}
                          style={{ width: 24, height: 24 }}
                        />
                      ) : (
                        <SymbolView
                          name="figure.strengthtraining.traditional"
                          tintColor="#525252"
                          size={12}
                        />
                      )}
                    </View>
                    <Text
                      className="text-neutral-300 text-[11px] font-bold ml-2"
                      numberOfLines={1}
                    >
                      {exerciseNameFor(nextExerciseId)}
                    </Text>
                  </View>
                </View>
              )}

              {/* Tarjeta grande de la serie actual */}
              <View className="flex-1 bg-ink-900 border border-ink-800 rounded-3xl px-6 py-5 items-center">
                <View className="w-24 h-24 rounded-2xl bg-ink-800 items-center justify-center mb-3 overflow-hidden">
                  {exerciseImageFor(currentExerciseId!) ? (
                    <Image
                      source={{ uri: exerciseImageFor(currentExerciseId!) }}
                      style={{ width: 96, height: 96 }}
                      contentFit="cover"
                    />
                  ) : (
                    <SymbolView
                      name="figure.strengthtraining.traditional"
                      tintColor="#27C8F5"
                      size={40}
                    />
                  )}
                </View>

                <Text
                  className="text-white font-black text-lg text-center"
                  numberOfLines={2}
                >
                  {exerciseNameFor(currentExerciseId!)}
                </Text>
                <Text className="text-brand-500 font-bold text-xs mt-1 uppercase tracking-wide">
                  Serie {positionInExercise} de {totalInExercise}
                </Text>
                <Text className="text-neutral-500 text-[11px] mt-1">
                  Anterior: {formatPreviousSet(currentPrevious, currentTrackingType)}
                </Text>

                <View className="flex-row items-center mt-4 justify-center">
                  {TRACKING_FIELDS[currentTrackingType].map((f) => (
                    <View key={f.key} className="items-center mx-2">
                      <Text className="text-neutral-500 text-[10px] font-bold uppercase mb-1">
                        {f.header}
                      </Text>
                      <TextInput
                        value={currentDraft[f.key]}
                        onChangeText={(v) => handleDraftChange(currentSet.id, f.key, v)}
                        onEndEditing={() => handleBlur(currentGroup, currentSet)}
                        placeholder={f.placeholder}
                        placeholderTextColor="#525252"
                        keyboardType="numeric"
                        className="bg-ink-950 text-white text-xl font-black text-center py-3 rounded-2xl border border-ink-800"
                        style={{ width: 96 }}
                      />
                    </View>
                  ))}
                </View>

                <View className="flex-row items-center mt-4">
                  <TouchableOpacity
                    onPress={() => handleStartRest(currentGroup)}
                    className="flex-row items-center bg-ink-800 px-3 py-2 rounded-xl mr-2"
                  >
                    <SymbolView name="timer" tintColor="#a3a3a3" size={13} />
                    <Text className="text-neutral-300 text-[11px] font-bold ml-1.5">
                      Descanso
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleAddSet(currentGroup)}
                    className="flex-row items-center bg-ink-800 px-3 py-2 rounded-xl mr-2"
                  >
                    <SymbolView name="plus" tintColor="#27C8F5" size={13} />
                    <Text className="text-brand-400 text-[11px] font-bold ml-1.5">
                      Serie
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteSet(currentGroup, currentSet)}
                    className="bg-ink-800 p-2 rounded-xl"
                  >
                    <SymbolView name="trash" tintColor="#ef4444" size={13} />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => handleToggleComplete(currentGroup, currentSet)}
                  className={`w-16 h-16 rounded-full mt-4 items-center justify-center border-4 ${
                    currentSet.is_completed
                      ? "bg-brand-500 border-brand-500"
                      : "bg-transparent border-ink-700"
                  }`}
                >
                  <SymbolView
                    name="checkmark"
                    tintColor={currentSet.is_completed ? "#000000" : "#404040"}
                    size={26}
                  />
                </TouchableOpacity>
              </View>

              {/* Flechas de navegación */}
              <View className="flex-row justify-between items-center py-3 px-2">
                <TouchableOpacity onPress={handlePrev} disabled={currentStepIndex <= 0}>
                  <SymbolView
                    name="chevron.left.circle.fill"
                    tintColor={currentStepIndex <= 0 ? "#262626" : "#a3a3a3"}
                    size={30}
                  />
                </TouchableOpacity>
                <Text className="text-neutral-500 text-xs font-bold">
                  {currentStepIndex + 1} / {steps.length}
                </Text>
                <TouchableOpacity
                  onPress={handleNext}
                  disabled={currentStepIndex >= steps.length - 1}
                >
                  <SymbolView
                    name="chevron.right.circle.fill"
                    tintColor={currentStepIndex >= steps.length - 1 ? "#262626" : "#a3a3a3"}
                    size={30}
                  />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Pie fijo */}
          <View className="px-5 pb-3">
            <TouchableOpacity
              onPress={handleFinish}
              activeOpacity={0.85}
              className="bg-brand-500 py-3.5 rounded-2xl flex-row justify-center items-center shadow-lg shadow-brand-500/20 mb-1"
            >
              <SymbolView name="checkmark.circle.fill" tintColor="#000000" size={16} />
              <Text className="text-ink-950 font-black text-xs uppercase tracking-wider ml-2">
                Terminar Entrenamiento
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleDiscard} className="py-2 items-center">
              <Text className="text-red-500 font-bold text-[11px] uppercase tracking-wider">
                Descartar Entrenamiento
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* MODAL: override de descanso a nivel sesión */}
      <Modal
        visible={isRestPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsRestPickerVisible(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-8">
          <View className="bg-ink-900 border border-ink-800 rounded-2xl p-6 w-full">
            <Text className="text-white font-black text-base mb-1 text-center">
              Tiempo de Descanso
            </Text>
            <Text className="text-neutral-500 text-xs text-center mb-4">
              Aplica a todas las series de este entrenamiento, en vez del que planeó tu coach.
            </Text>
            <View className="flex-row justify-center flex-wrap">
              {REST_PRESETS.map((secs) => (
                <TouchableOpacity
                  key={secs}
                  onPress={() => {
                    setRestOverrideSeconds(secs);
                    setIsRestPickerVisible(false);
                  }}
                  className={`px-4 py-2.5 rounded-xl border mr-2 mb-2 ${
                    restOverrideSeconds === secs
                      ? "bg-brand-500 border-brand-500"
                      : "bg-ink-800 border-ink-700"
                  }`}
                >
                  <Text
                    className={`font-bold text-sm ${
                      restOverrideSeconds === secs ? "text-ink-950" : "text-white"
                    }`}
                  >
                    {secs}s
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => {
                setRestOverrideSeconds(null);
                setIsRestPickerVisible(false);
              }}
              className="py-2 items-center mt-2"
            >
              <Text className="text-neutral-400 text-xs font-bold">
                Usar el de mi coach
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
