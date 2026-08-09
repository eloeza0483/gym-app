import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing,
  LinearTransition,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Button, Card, Chip, ExerciseThumb, Pill, PressableScale, Screen } from "@/components/ui";
import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import {
  RoutineTemplate,
  SessionSet,
  SET_TYPE_LABELS,
  SetType,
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
import { colors, ink, setTypeColors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import { InterFamily } from "@/theme/fonts";
import { safeHaptic } from "@/utils/haptics";
import { useWorkoutLiveActivity } from "@/hooks/useWorkoutLiveActivity";
import {
  WorkoutActivityCurrentStep,
  WorkoutActivityRestTarget,
  buildWorkoutActivityProps,
} from "@/utils/liveActivity";

const DEFAULT_REST_SECONDS = 60;
const REST_PRESETS = [30, 60, 90, 120];
const SET_INPUT_ACCESSORY_ID = "workout-set-input-accessory";

const CARD_SLIDE_DISTANCE = 28;
const CARD_ENTER_DURATION = 240;
const CARD_EXIT_DURATION = 180;
const COMPLETE_ADVANCE_DELAY_MS = 260;
// Con esta cantidad de series o menos, la tira de historial reparte las
// fichas a lo ancho completo en vez de dejar espacio vacío; con más,
// cambia a modo scroll con fichas de ancho fijo.
const HISTORY_STRIP_FILL_MAX_ITEMS = 5;

// Color por tipo de serie — "normal" no lleva badge (es el caso por
// default, marcarlo sería ruido visual constante).
const SET_TYPE_COLORS: Partial<Record<SetType, string>> = {
  warmup: setTypeColors.warmup,
  drop: setTypeColors.drop,
  failure: setTypeColors.failure,
};

type NavDirection = "forward" | "back" | "none";

// Animaciones custom (en vez de los builders FadeIn/FadeOut) porque necesitamos
// combinar opacity + translateX, y `withInitialValues` de FadeIn solo tipa opacity.
function cardEnterAnimation(direction: NavDirection) {
  "worklet";
  const fromX =
    direction === "none" ? 0 : direction === "forward" ? CARD_SLIDE_DISTANCE : -CARD_SLIDE_DISTANCE;
  return () => {
    "worklet";
    return {
      initialValues: { opacity: 0, transform: [{ translateX: fromX }] },
      animations: {
        opacity: withTiming(1, {
          duration: CARD_ENTER_DURATION,
          easing: Easing.out(Easing.cubic),
        }),
        transform: [
          {
            translateX: withTiming(0, {
              duration: CARD_ENTER_DURATION,
              easing: Easing.out(Easing.cubic),
            }),
          },
        ],
      },
    };
  };
}

function cardExitAnimation() {
  "worklet";
  return () => {
    "worklet";
    return {
      initialValues: { opacity: 1 },
      animations: {
        opacity: withTiming(0, {
          duration: CARD_EXIT_DURATION,
          easing: Easing.in(Easing.cubic),
        }),
      },
    };
  };
}

function historyChipEnterAnimation() {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ translateX: 12 }, { scale: 0.9 }] },
    animations: {
      opacity: withTiming(1, { duration: 200 }),
      transform: [
        { translateX: withTiming(0, { duration: 200 }) },
        { scale: withTiming(1, { duration: 200 }) },
      ],
    },
  };
}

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
    // Auto-progresión (Paso 20): si el coach dejó un objetivo y el alumno
    // todavía no registró nada, el input arranca cargado con ese peso. Si lo
    // completa sin editarlo, queda registrado como el peso que hizo — que es
    // justo lo que significa "cumplió el objetivo".
    weight:
      set.actual_weight !== undefined
        ? String(set.actual_weight)
        : set.planned_weight !== undefined
          ? String(set.planned_weight)
          : "",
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
  const accent = useAccentTheme();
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
  // Inicio del descanso activo — junto con `restEndsAt` forma el rango que
  // necesita la Live Activity (`Text(timerInterval:)` de SwiftUI cuenta
  // sola, pero necesita ambos extremos). No existía antes de la Fase D
  // porque nada en pantalla lo necesitaba (el reloj de descanso ya se
  // calcula solo con `restEndsAt` + `nowTick`).
  const [restStartedAt, setRestStartedAt] = useState<number | null>(null);
  // Qué serie va a quedar activa cuando termine el descanso, capturado al
  // iniciar el descanso — no se recalcula en vivo porque el avance
  // automático (retrasado 260ms) mueve el puntero mientras el descanso
  // sigue corriendo, detrás de la pantalla completa que ya no lo muestra.
  const [restContext, setRestContext] = useState<{
    targetStepId: string | null;
    originExerciseId: string;
  } | null>(null);
  const [restOverrideSeconds, setRestOverrideSeconds] = useState<number | null>(null);
  const [isRestPickerVisible, setIsRestPickerVisible] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // El puntero a la serie actual es un id, nunca un índice — así ninguna
  // mutación (borrar/agregar) puede dejarlo apuntando a algo que ya no existe.
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);
  // Dirección de la última navegación, para animar la tarjeta de serie actual
  // hacia el lado correcto (o solo fundido si no aplica, ej. al borrar).
  const [navDirection, setNavDirection] = useState<NavDirection>("forward");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const advanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const completionScale = useSharedValue(1);
  const completionProgress = useSharedValue(0);

  const steps: Step[] = useMemo(
    () => groups.flatMap((g) => g.sets.map((set) => ({ group: g, set }))),
    [groups]
  );
  const currentStepIndex = steps.findIndex((s) => s.set.id === currentStepId);
  // Hasta dónde se puede navegar con "siguiente": la primera serie sin
  // completar (o el final, si ya está todo hecho). Así se puede volver a
  // donde ibas después de retroceder a revisar, sin poder saltarte de un
  // salto una serie que todavía no has hecho.
  const firstIncompleteIndex = steps.findIndex((s) => !s.set.is_completed);
  const maxNavigableIndex = firstIncompleteIndex === -1 ? steps.length - 1 : firstIncompleteIndex;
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

  useEffect(() => {
    return () => {
      if (advanceTimeoutRef.current) clearTimeout(advanceTimeoutRef.current);
    };
  }, []);

  // Mientras el teclado está abierto, el pie con Terminar/Descartar se
  // esconde para que la tarjeta de la serie actual (y su botón de completar)
  // se quede con todo el espacio vertical disponible.
  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const elapsedSeconds = session
    ? (nowTick - new Date(session.started_at).getTime()) / 1000
    : 0;
  const restRemainingSeconds = restEndsAt
    ? Math.max(0, (restEndsAt - nowTick) / 1000)
    : 0;

  // Único punto que limpia el descanso — los 3 sitios que antes lo hacían
  // por separado (este auto-cierre, el gesto de cerrar el modal, "Saltar
  // Descanso") ahora pasan por acá, para que `restStartedAt` nunca quede
  // desincronizado de `restEndsAt`/`restContext` (la Fase D lo agregó como
  // parte del rango que necesita la Live Activity).
  const clearRest = () => {
    setRestEndsAt(null);
    setRestContext(null);
    setRestStartedAt(null);
  };

  // Cuando el descanso llega a 0 solo, se cierra la pantalla de descanso
  // sola y avisa con un haptic — "Saltar" es la salida manual, esta es la
  // salida por tiempo cumplido.
  useEffect(() => {
    if (restEndsAt && nowTick >= restEndsAt) {
      clearRest();
      safeHaptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
    }
  }, [nowTick, restEndsAt]);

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

  const handleToggleComplete = (group: WorkoutExerciseGroup, set: SessionSet) => {
    const willComplete = !set.is_completed;
    persistSet(group, set, {
      ...parsedOverridesFromDraft(set.id),
      is_completed: willComplete,
    });

    safeHaptic(() =>
      Haptics.impactAsync(
        willComplete ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
      )
    );

    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }

    if (willComplete) {
      // Mismo fallback que el botón manual de "Descanso": si el coach no
      // configuró rest_seconds para este ejercicio, se usa el default de la
      // app en vez de no descansar — aplica igual entre series de un mismo
      // ejercicio que al pasar al siguiente, porque el descanso siempre
      // corresponde al ejercicio que se acaba de completar.
      const restSeconds =
        restOverrideSeconds ??
        restSecondsByExercise[group.sessionExercise.exercise_id] ??
        DEFAULT_REST_SECONDS;
      const restStartedAtValue = Date.now();
      setRestStartedAt(restStartedAtValue);
      setRestEndsAt(restStartedAtValue + restSeconds * 1000);

      // Se retrasa el avance para que el pop del botón de completar se vea
      // antes de que la tarjeta cambie de serie — si no, React agrupa ambos
      // cambios en el mismo commit y se siente instantáneo/confuso.
      const nextStep = steps[currentStepIndex + 1];
      setRestContext({
        targetStepId: nextStep ? nextStep.set.id : null,
        originExerciseId: group.sessionExercise.exercise_id,
      });
      if (nextStep) {
        setNavDirection("forward");
        advanceTimeoutRef.current = setTimeout(() => {
          setCurrentStepId(nextStep.set.id);
          advanceTimeoutRef.current = null;
        }, COMPLETE_ADVANCE_DELAY_MS);
      }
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
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    const oldIndex = steps.findIndex((s) => s.set.id === set.id);
    if (set.id === currentStepId) setNavDirection("none");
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
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    if (currentStepIndex > 0) {
      safeHaptic(() => Haptics.selectionAsync());
      setNavDirection("back");
      setCurrentStepId(steps[currentStepIndex - 1].set.id);
    }
  };

  const handleNext = () => {
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    if (currentStepIndex >= 0 && currentStepIndex < maxNavigableIndex) {
      safeHaptic(() => Haptics.selectionAsync());
      setNavDirection("forward");
      setCurrentStepId(steps[currentStepIndex + 1].set.id);
    }
  };

  const handleFinish = () => {
    const hasIncomplete = groups.some((g) => g.sets.some((s) => !s.is_completed));

    const doFinish = () => {
      if (!sessionId) return;
      finishWorkoutSession(sessionId);
      liveActivity.end();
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
            liveActivity.end();
            router.back();
          },
        },
      ]
    );
  };

  const currentGroup = currentStep?.group;
  const currentSet = currentStep?.set;
  const currentExerciseId = currentGroup?.sessionExercise.exercise_id;
  // Serie objetivo del descanso activo, resuelta desde el id capturado al
  // iniciar el descanso (ver restContext) — no desde el puntero en vivo.
  const restTargetStep = restContext?.targetStepId
    ? steps.find((s) => s.set.id === restContext.targetStepId)
    : undefined;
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
  // Historial visual de este ejercicio: solo lo ya completado, en orden — va
  // creciendo serie a serie a medida que el alumno avanza.
  const completedSetsForExercise = useMemo(
    () => (currentGroup?.sets ?? []).filter((s) => s.is_completed),
    [currentGroup]
  );

  // Live Activity (Paso 22, Fase D). `restTarget` reusa el mismo puntero
  // capturado (`restContext`) que ya arma el texto "Siguiente: Serie X de Y"
  // del modal de descanso — no se recalcula acá, mismo invariante que evita
  // el bug de "puntero una serie adelantado" documentado en HISTORY.md.
  const activityCurrentStep: WorkoutActivityCurrentStep | null =
    currentExerciseId && currentSet
      ? { exerciseId: currentExerciseId, positionInExercise, totalInExercise }
      : null;
  const activityRestTarget: WorkoutActivityRestTarget | null =
    restEndsAt !== null && restContext
      ? restTargetStep
        ? {
            exerciseId: restTargetStep.group.sessionExercise.exercise_id,
            setNumber: restTargetStep.set.set_number,
            originExerciseId: restContext.originExerciseId,
          }
        : null
      : null;

  const activityProps = useMemo(() => {
    if (!session) return null;
    return buildWorkoutActivityProps({
      routineName: session.name,
      startedAt: session.started_at,
      restStartedAt,
      restEndsAt,
      currentStep: activityCurrentStep,
      restTarget: activityRestTarget,
      completedSets: stats.completedSets,
      totalSets: stats.totalSets,
      accentColor: accent.brand,
      onAccentColor: accent.onBrand,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    session?.name,
    session?.started_at,
    restStartedAt,
    restEndsAt,
    activityCurrentStep?.exerciseId,
    activityCurrentStep?.positionInExercise,
    activityCurrentStep?.totalInExercise,
    activityRestTarget?.exerciseId,
    activityRestTarget?.setNumber,
    activityRestTarget?.originExerciseId,
    stats.completedSets,
    stats.totalSets,
    accent.brand,
    accent.onBrand,
  ]);

  // Solo iOS: `expo-widgets` no tiene módulo nativo en Android, y el hook ya
  // envuelve todo en try/catch por si acaso, pero ni vale la pena intentarlo.
  const liveActivity = useWorkoutLiveActivity({
    enabled: Platform.OS === "ios",
    sessionId,
    props: activityProps,
  });

  useEffect(() => {
    const isDone = currentSet?.is_completed ?? false;
    completionProgress.value = withTiming(isDone ? 1 : 0, { duration: 180 });
    completionScale.value = isDone
      ? withSequence(
          withTiming(1.16, { duration: 110, easing: Easing.out(Easing.quad) }),
          withSpring(1, { damping: 9, stiffness: 180 })
        )
      : withTiming(1, { duration: 120 });
  }, [currentSet?.id, currentSet?.is_completed, completionProgress, completionScale]);

  const completionButtonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: completionScale.value }],
    backgroundColor: interpolateColor(
      completionProgress.value,
      [0, 1],
      ["transparent", accent.brand]
    ),
    borderColor: interpolateColor(
      completionProgress.value,
      [0, 1],
      [ink[700], accent.brand]
    ),
  }));

  return (
    <Screen edges={["top", "left", "right", "bottom"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          {/* Cabecera */}
          <View className="flex-row justify-between items-center px-6 py-4 border-b border-ink-900">
            <PressableScale onPress={() => router.back()} accessibilityRole="button">
              <Text className="text-neutral-400 text-sm font-semibold">Salir</Text>
            </PressableScale>
            <Text
              className="flex-1 text-base font-extrabold text-white text-center mx-2"
              numberOfLines={1}
            >
              {session?.name ?? ""}
            </Text>
            <View className="flex-row items-center">
              <PressableScale
                onPress={() => setIsRestPickerVisible(true)}
                accessibilityRole="button"
                className="ml-4"
              >
                <SymbolView
                  name="timer"
                  tintColor={restOverrideSeconds ? accent.brand : colors.icon}
                  size={20}
                />
              </PressableScale>
              <PressableScale onPress={handleDiscard} accessibilityRole="button" className="ml-4">
                <SymbolView name="trash" tintColor={colors.iconMuted} size={19} />
              </PressableScale>
            </View>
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

          {!currentStep || !currentGroup || !currentSet || !currentDraft ? (
            <View className="flex-1 items-center justify-center px-6">
              <SymbolView
                name="figure.strengthtraining.traditional"
                tintColor={accent.brand}
                size={40}
              />
              <Text className="text-white font-bold text-base mt-4 text-center">
                Sin series en este entrenamiento
              </Text>
              <Text className="text-neutral-500 text-xs text-center mt-2 max-w-[260px] font-normal">
                Esta rutina no tiene series cargadas. Consulta a tu coach.
              </Text>
            </View>
          ) : (
            <View className="flex-1 px-5 pt-3 pb-1">
              {/* Miniatura del siguiente ejercicio */}
              {nextExerciseId && (
                <View className="items-center mb-3">
                  <Text className="text-neutral-500 text-[10px] font-bold uppercase mb-1.5">
                    Siguiente
                  </Text>
                  <View className="flex-row items-center self-center bg-ink-900 border border-ink-800 rounded-full pl-1 pr-3 py-1">
                    <ExerciseThumb
                      uri={exerciseImageFor(nextExerciseId)}
                      size={24}
                      shape="circle"
                      placeholderTint={colors.iconSubtle}
                    />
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
              <Card padding="none" radius="xl" className="flex-1 overflow-hidden">
              <ScrollView
                contentContainerStyle={styles.cardScrollContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
              >
                <Animated.View
                  layout={LinearTransition.duration(220).easing(Easing.out(Easing.cubic))}
                  style={styles.cardContent}
                >
                  <Animated.View
                    key={currentStepId}
                    entering={cardEnterAnimation(navDirection)}
                    exiting={cardExitAnimation()}
                    style={styles.cardContent}
                  >
                    <ExerciseThumb
                      uri={exerciseImageFor(currentExerciseId!)}
                      size={96}
                      className="mb-3"
                    />

                    <Text
                      className="text-white font-black text-lg text-center"
                      numberOfLines={2}
                    >
                      {exerciseNameFor(currentExerciseId!)}
                    </Text>
                    <Text className="text-brand-500 font-bold text-xs mt-1 uppercase tracking-wide">
                      Serie {positionInExercise} de {totalInExercise}
                    </Text>
                    {currentSet.set_type !== "normal" && (
                      <View
                        style={[
                          styles.setTypeBadge,
                          { borderColor: SET_TYPE_COLORS[currentSet.set_type] },
                        ]}
                      >
                        <Text
                          style={[
                            styles.setTypeBadgeText,
                            { color: SET_TYPE_COLORS[currentSet.set_type] },
                          ]}
                        >
                          {SET_TYPE_LABELS[currentSet.set_type]}
                        </Text>
                      </View>
                    )}
                    <Text className="text-neutral-500 text-[11px] mt-1 font-normal">
                      Anterior: {formatPreviousSet(currentPrevious, currentTrackingType)}
                    </Text>

                    {/* Objetivo de auto-progresión (Paso 20). Solo aparece si el
                        coach configuró una regla para este ejercicio; el input
                        de peso ya viene precargado con este mismo número. */}
                    {currentSet.planned_weight !== undefined && (
                      <View className="mt-2">
                        <Pill
                          variant="brand"
                          label={`Objetivo ${currentSet.planned_weight} kg`}
                        />
                      </View>
                    )}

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
                            onSubmitEditing={() => Keyboard.dismiss()}
                            returnKeyType="done"
                            inputAccessoryViewID={
                              Platform.OS === "ios" ? SET_INPUT_ACCESSORY_ID : undefined
                            }
                            placeholder={f.placeholder}
                            placeholderTextColor={colors.textPlaceholderDim}
                            keyboardType="numeric"
                            className="bg-ink-950 text-white text-xl font-black text-center py-3 rounded-2xl border border-ink-800"
                            style={{ width: 96 }}
                          />
                        </View>
                      ))}
                    </View>
                  </Animated.View>
                </Animated.View>

                <View className="flex-row items-center mt-4">
                  <PressableScale
                    onPress={() => handleAddSet(currentGroup)}
                    accessibilityRole="button"
                    className="flex-row items-center bg-ink-800 px-3 py-2 rounded-xl mr-2"
                  >
                    <SymbolView name="plus" tintColor={accent.brand} size={13} />
                    <Text className="text-brand-400 text-[11px] font-bold ml-1.5">
                      Serie
                    </Text>
                  </PressableScale>
                  {/* Solo se puede borrar una serie que el alumno agregó en
                      caliente — las que vienen de la plantilla del coach no
                      tienen esta opción. */}
                  {currentSet.is_extra && (
                    <PressableScale
                      onPress={() => handleDeleteSet(currentGroup, currentSet)}
                      accessibilityRole="button"
                      className="bg-ink-800 p-2 rounded-xl"
                    >
                      <SymbolView name="trash" tintColor={colors.danger} size={13} />
                    </PressableScale>
                  )}
                </View>

                <TouchableOpacity
                  onPress={() => handleToggleComplete(currentGroup, currentSet)}
                  activeOpacity={0.85}
                >
                  <Animated.View
                    style={[styles.completionCircle, completionButtonAnimatedStyle]}
                  >
                    <SymbolView
                      name="checkmark"
                      tintColor={currentSet.is_completed ? accent.onBrand : colors.iconDisabled}
                      size={26}
                    />
                  </Animated.View>
                </TouchableOpacity>

                {/* Historial visual: cada serie completada de este ejercicio se
                    agrega aquí en el momento en que se marca, con su propia
                    animación de entrada — no se muestran huecos de series sin hacer. */}
                {completedSetsForExercise.length > 0 && (() => {
                  const shouldFillWidth =
                    completedSetsForExercise.length <= HISTORY_STRIP_FILL_MAX_ITEMS;
                  const items = completedSetsForExercise.map((s, idx) => {
                    const value = formatPreviousSet(s, currentTrackingType);
                    return (
                      <Animated.View
                        key={s.id}
                        entering={historyChipEnterAnimation}
                        layout={LinearTransition.duration(200)}
                        style={[
                          styles.historyStripItem,
                          shouldFillWidth
                            ? styles.historyStripItemFill
                            : styles.historyStripItemScroll,
                          idx < completedSetsForExercise.length - 1 &&
                            styles.historyStripDivider,
                          s.id === currentSet.id && styles.historyStripItemActive,
                        ]}
                      >
                        <View style={styles.historyStripLabelRow}>
                          {s.set_type !== "normal" && (
                            <View
                              style={[
                                styles.historyStripDot,
                                { backgroundColor: SET_TYPE_COLORS[s.set_type] },
                              ]}
                            />
                          )}
                          <Text style={styles.historyStripLabel}>S{s.set_number}</Text>
                        </View>
                        <Text style={styles.historyStripValue}>
                          {value === "-" ? "–" : value}
                        </Text>
                      </Animated.View>
                    );
                  });

                  return (
                    <View className="w-full mt-5 pt-4 border-t border-ink-800">
                      <Text className="text-neutral-500 text-[10px] font-bold uppercase mb-2">
                        Historial
                      </Text>
                      <View style={styles.historyStrip}>
                        {shouldFillWidth ? (
                          <View style={styles.historyStripRow}>{items}</View>
                        ) : (
                          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {items}
                          </ScrollView>
                        )}
                      </View>
                    </View>
                  );
                })()}
              </ScrollView>
              </Card>

              {/* Retroceder para corregir una serie anterior, o volver a
                  avanzar hasta donde ibas (nunca más allá de la primera
                  serie sin completar) */}
              <View className="flex-row items-center py-3 px-2">
                <PressableScale
                  onPress={handlePrev}
                  disabled={currentStepIndex <= 0}
                  accessibilityRole="button"
                >
                  <SymbolView
                    name="chevron.left.circle.fill"
                    tintColor={currentStepIndex <= 0 ? colors.iconOff : colors.icon}
                    size={30}
                  />
                </PressableScale>
                <Text className="text-neutral-500 text-xs font-bold mx-3">
                  {currentStepIndex + 1} / {steps.length}
                </Text>
                <PressableScale
                  onPress={handleNext}
                  disabled={currentStepIndex >= maxNavigableIndex}
                  accessibilityRole="button"
                >
                  <SymbolView
                    name="chevron.right.circle.fill"
                    tintColor={currentStepIndex >= maxNavigableIndex ? colors.iconOff : colors.icon}
                    size={30}
                  />
                </PressableScale>
              </View>
            </View>
          )}

          {/* Pie fijo — se esconde con el teclado abierto para no robarle
              espacio a la tarjeta de la serie actual. Descartar vive como
              ícono en la cabecera (acción destructiva, no debe competir
              visualmente con Terminar). */}
          {!isKeyboardVisible && (
            <View className="px-5 pb-3">
              <Button
                label="Terminar Entrenamiento"
                variant="primary"
                size="md"
                icon="checkmark.circle.fill"
                onPress={handleFinish}
              />
            </View>
          )}
        </KeyboardAvoidingView>

      {/* MODAL: descanso a pantalla completa — se puede esperar o saltar */}
      <Modal
        visible={restEndsAt !== null}
        transparent
        animationType="fade"
        onRequestClose={clearRest}
      >
        <Screen edges={["top", "left", "right", "bottom"]}>
          <View className="flex-1 items-center justify-between px-8 py-8">
            <Text className="text-neutral-500 text-xs font-black uppercase tracking-[3px] mt-6">
              Descanso
            </Text>

            <View className="items-center">
              <View style={styles.restClockRing}>
                <Text className="text-white font-black" style={styles.restClockText}>
                  {formatMMSS(restRemainingSeconds)}
                </Text>
              </View>
              {restTargetStep && restContext ? (
                <Text className="text-neutral-400 text-sm font-semibold mt-6 text-center">
                  {restTargetStep.group.sessionExercise.exercise_id ===
                  restContext.originExerciseId
                    ? `Siguiente: Serie ${restTargetStep.set.set_number} de ${exerciseNameFor(restContext.originExerciseId)}`
                    : `Sigue: ${exerciseNameFor(restTargetStep.group.sessionExercise.exercise_id)}`}
                </Text>
              ) : (
                <Text className="text-neutral-400 text-sm font-semibold mt-6 text-center">
                  Última serie del entrenamiento
                </Text>
              )}
            </View>

            <Button
              label="Saltar Descanso"
              variant="secondary"
              size="md"
              onPress={clearRest}
            />
          </View>
        </Screen>
      </Modal>

      {Platform.OS === "ios" && (
        <InputAccessoryView nativeID={SET_INPUT_ACCESSORY_ID}>
          <View style={styles.keyboardAccessory}>
            <TouchableOpacity onPress={() => Keyboard.dismiss()} hitSlop={10}>
              <Text style={styles.keyboardAccessoryText}>Listo</Text>
            </TouchableOpacity>
          </View>
        </InputAccessoryView>
      )}

      {/* MODAL: override de descanso a nivel sesión */}
      <Modal
        visible={isRestPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsRestPickerVisible(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-8">
          <Card padding="lg" radius="lg" className="w-full">
            <Text className="text-white font-black text-base mb-1 text-center">
              Tiempo de Descanso
            </Text>
            <Text className="text-neutral-500 text-xs text-center mb-4 font-normal">
              Aplica a todas las series de este entrenamiento, en vez del que planeó tu coach.
            </Text>
            <View className="flex-row justify-center flex-wrap">
              {REST_PRESETS.map((secs) => (
                <Chip
                  key={secs}
                  label={`${secs}s`}
                  selected={restOverrideSeconds === secs}
                  onPress={() => {
                    setRestOverrideSeconds(secs);
                    setIsRestPickerVisible(false);
                  }}
                  className="mr-2 mb-2"
                />
              ))}
            </View>
            <PressableScale
              onPress={() => {
                setRestOverrideSeconds(null);
                setIsRestPickerVisible(false);
              }}
              accessibilityRole="button"
              className="py-2 items-center mt-2"
            >
              <Text className="text-neutral-400 text-xs font-bold">
                Usar el de mi coach
              </Text>
            </PressableScale>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  restClockRing: {
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 6,
    borderColor: "rgba(39, 200, 245, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  restClockText: {
    fontSize: 56,
    fontVariant: ["tabular-nums"],
  },
  cardScrollContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  cardContent: {
    width: "100%",
    alignItems: "center",
  },
  completionCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 4,
    marginTop: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  historyStrip: {
    backgroundColor: ink[800],
    borderRadius: 14,
    overflow: "hidden",
  },
  historyStripRow: {
    flexDirection: "row",
    width: "100%",
  },
  historyStripItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  historyStripItemScroll: {
    minWidth: 64,
  },
  historyStripItemFill: {
    flex: 1,
  },
  historyStripDivider: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.borderOnElevated,
  },
  historyStripItemActive: {
    backgroundColor: "rgba(39, 200, 245, 0.10)",
  },
  historyStripLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  historyStripDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 4,
  },
  historyStripLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontFamily: InterFamily.base,
    fontWeight: "700",
  },
  historyStripValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontFamily: InterFamily.base,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  setTypeBadge: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  setTypeBadgeText: {
    fontSize: 10,
    fontFamily: InterFamily.base,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  keyboardAccessory: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    backgroundColor: ink[800],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderOnElevated,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  keyboardAccessoryText: {
    // Se queda en cian fijo a propósito: vive en StyleSheet.create, fuera del
    // árbol de React (mismo motivo ya documentado para "Listo" del
    // InputAccessoryView en HISTORY.md — no puede llamar a useAccentTheme).
    color: colors.brand,
    fontSize: 15,
    fontFamily: InterFamily.base,
    fontWeight: "700",
  },
});
