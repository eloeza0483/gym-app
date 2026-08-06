import { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Animated, { Easing, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { CURRENT_STUDENT_ID } from "@/constants/students";
import { WorkoutSession } from "@/interfaces/workout";
import { findIncompleteSession } from "@/utils/workoutSession";

// Distancia extra sobre el inset seguro para despegar la burbuja de la
// barra nativa de tabs (Liquid Glass/Material 3) — no hay una constante de
// altura de esa barra en el código, así que este valor se ajustó a ojo en
// el simulador.
const TAB_BAR_CLEARANCE = 78;

// Ruta donde la burbuja no debe mostrarse: la propia sesión activa (se
// vería flotando sobre sí misma).
const HIDDEN_ON_PATHS = ["/workout/active"];

// Animación custom (en vez de los builders Fade/Slide) para combinar
// opacity + translateY + scale en una sola entrada, mismo patrón que
// `cardEnterAnimation` en workout/active.tsx.
function bubbleEnterAnimation() {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 24 }, { scale: 0.92 }] },
    animations: {
      opacity: withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }),
      transform: [
        { translateY: withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) }) },
        { scale: withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }) },
      ],
    },
  };
}

function bubbleExitAnimation() {
  "worklet";
  return {
    initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
    animations: {
      opacity: withTiming(0, { duration: 160, easing: Easing.in(Easing.cubic) }),
      transform: [{ translateY: withTiming(16, { duration: 160, easing: Easing.in(Easing.cubic) }) }],
    },
  };
}

export function ResumeWorkoutBubble() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [incompleteSession, setIncompleteSession] = useState<WorkoutSession | null>(null);

  useEffect(() => {
    setIncompleteSession(findIncompleteSession(CURRENT_STUDENT_ID) ?? null);
  }, [pathname]);

  const isHiddenHere = HIDDEN_ON_PATHS.some((p) => pathname.includes(p));

  if (!incompleteSession || isHiddenHere) return null;

  const handleResume = () => {
    router.push(`/(student)/workout/active?sessionId=${incompleteSession.id}`);
  };

  return (
    <Animated.View
      entering={bubbleEnterAnimation}
      exiting={bubbleExitAnimation}
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: insets.bottom + TAB_BAR_CLEARANCE,
      }}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        onPress={handleResume}
        activeOpacity={0.88}
        className="bg-ink-900 border border-brand-500/30 rounded-3xl px-5 py-4 flex-row items-center shadow-lg shadow-brand-500/20"
      >
        <View className="w-12 h-12 rounded-full bg-brand-500/15 justify-center items-center mr-4">
          <SymbolView name="figure.strengthtraining.traditional" tintColor="#27C8F5" size={22} />
        </View>

        <View className="flex-1">
          <Text className="text-[10px] font-bold text-brand-500 uppercase tracking-widest">
            Entrenamiento en curso
          </Text>
          <Text className="text-white text-base font-bold mt-0.5" numberOfLines={1}>
            {incompleteSession.name}
          </Text>
          <Text className="text-neutral-500 text-xs mt-0.5">Toca para continuar</Text>
        </View>

        <View className="w-10 h-10 rounded-full bg-brand-500 justify-center items-center ml-2">
          <SymbolView name="play.fill" tintColor="#000000" size={14} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}
