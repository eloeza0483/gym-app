import { HStack, Image, ProgressView, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  background,
  cornerRadius,
  font,
  foregroundColor,
  frame,
  monospacedDigit,
  padding,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity } from "expo-widgets";
import type { WorkoutActivityProps } from "@/utils/liveActivity";

/**
 * La directiva `'widget'` hace que babel stringifique esta función para que
 * el proceso nativo la re-evalúe con props frescas — es una caja cerrada tipo
 * worklet: solo ve `props`, sin closures sobre el módulo, sin MMKV. Todo en
 * un solo archivo, una sola función — no factorizar modo trabajo/descanso en
 * helpers, el stringificador no puede capturarlos (ver HISTORY.md → Live
 * Activity (Paso 22)).
 *
 * Sin campo `mode`: el modo se deriva de `restEndsAt !== null`, mismo
 * invariante que ya usa `active.tsx` para el modal de descanso a pantalla
 * completa — una máquina de estados menos que desincronizar.
 */
function WorkoutActivity(props: WorkoutActivityProps) {
  "widget";

  const isResting = props.restEndsAt !== null && props.restStartedAt !== null;
  const startedAt = new Date(props.startedAt);
  // Cota superior arbitraria: `timerInterval` es un rango, no una duración —
  // 4h es más que cualquier sesión real, solo define dónde el reloj se
  // congelaría si nadie lo actualiza.
  const elapsedUpperBound = new Date(props.startedAt + 4 * 60 * 60 * 1000);
  const restStart = isResting ? new Date(props.restStartedAt as number) : null;
  const restEnd = isResting ? new Date(props.restEndsAt as number) : null;

  const iconName = isResting ? "hourglass" : "flame.fill";
  const setsLabel = `${props.completedSets}/${props.totalSets}`;

  // El reloj SwiftUI enmascara dígitos (`1:--`) sin `monospacedDigit()` +
  // ancho reservado — descubierto en el spike de la Fase B. 150pt es el
  // primer ancho que cubre "H:MM:SS" en el tamaño grande del banner; falta
  // confirmarlo visualmente en simulador junto con el resto de la Fase C.
  const bannerTimer = isResting && restStart && restEnd ? (
    <Text
      timerInterval={{ lower: restStart, upper: restEnd }}
      countsDown
      modifiers={[
        font({ weight: "bold", design: "rounded", size: 34 }),
        monospacedDigit(),
        frame({ width: 150 }),
        foregroundColor("#FFFFFF"),
      ]}
    />
  ) : (
    <Text
      timerInterval={{ lower: startedAt, upper: elapsedUpperBound }}
      countsDown={false}
      modifiers={[
        font({ weight: "bold", design: "rounded", size: 34 }),
        monospacedDigit(),
        frame({ width: 150 }),
        foregroundColor("#FFFFFF"),
      ]}
    />
  );

  const compactTimer = isResting && restStart && restEnd ? (
    <Text
      timerInterval={{ lower: restStart, upper: restEnd }}
      countsDown
      modifiers={[
        font({ weight: "semibold", size: 13 }),
        monospacedDigit(),
        frame({ width: 46 }),
        foregroundColor("#FFFFFF"),
      ]}
    />
  ) : (
    <Text
      timerInterval={{ lower: startedAt, upper: elapsedUpperBound }}
      countsDown={false}
      modifiers={[
        font({ weight: "semibold", size: 13 }),
        monospacedDigit(),
        frame({ width: 46 }),
        foregroundColor("#FFFFFF"),
      ]}
    />
  );

  const expandedTimer = isResting && restStart && restEnd ? (
    <Text
      timerInterval={{ lower: restStart, upper: restEnd }}
      countsDown
      modifiers={[
        font({ weight: "bold", design: "rounded", size: 22 }),
        monospacedDigit(),
        frame({ width: 90 }),
        foregroundColor("#FFFFFF"),
      ]}
    />
  ) : (
    <Text
      timerInterval={{ lower: startedAt, upper: elapsedUpperBound }}
      countsDown={false}
      modifiers={[
        font({ weight: "bold", design: "rounded", size: 22 }),
        monospacedDigit(),
        frame({ width: 90 }),
        foregroundColor("#FFFFFF"),
      ]}
    />
  );

  return {
    banner: (
      <VStack alignment="leading" spacing={10} modifiers={[padding({ horizontal: 16, vertical: 14 })]}>
        <HStack alignment="center" spacing={8}>
          <Image systemName={iconName} size={16} color={props.accentColor} />
          <Text modifiers={[font({ weight: "bold", size: 15 }), foregroundColor("#FFFFFF")]}>
            {props.routineName}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ weight: "bold", size: 12 }),
              foregroundColor(props.onAccentColor),
              padding({ horizontal: 8, vertical: 3 }),
              background(props.accentColor),
              cornerRadius(20),
            ]}
          >
            {setsLabel}
          </Text>
        </HStack>
        <HStack alignment="center" spacing={12}>
          {bannerTimer}
          <VStack alignment="leading" spacing={4}>
            <Text
              modifiers={[font({ weight: "semibold", size: 13 }), foregroundColor("#B3B3B3")]}
            >
              {props.nextLabel}
            </Text>
            {isResting && restStart && restEnd ? (
              <ProgressView
                timerInterval={{ lower: restStart, upper: restEnd }}
                countsDown
                modifiers={[tint(props.accentColor)]}
              />
            ) : null}
          </VStack>
        </HStack>
      </VStack>
    ),
    compactLeading: <Image systemName={iconName} size={14} color={props.accentColor} />,
    compactTrailing: compactTimer,
    minimal: <Image systemName={iconName} size={13} color={props.accentColor} />,
    expandedLeading: (
      <VStack alignment="leading" spacing={3}>
        <Image systemName={iconName} size={16} color={props.accentColor} />
        <Text
          modifiers={[font({ weight: "bold", size: 13 }), foregroundColor("#FFFFFF")]}
        >
          {props.routineName}
        </Text>
      </VStack>
    ),
    expandedTrailing: expandedTimer,
    expandedBottom: (
      <VStack alignment="leading" spacing={4}>
        <Text
          modifiers={[font({ weight: "semibold", size: 13 }), foregroundColor("#B3B3B3")]}
        >
          {props.nextLabel}
        </Text>
        <Text
          modifiers={[font({ weight: "bold", size: 11 }), foregroundColor(props.accentColor)]}
        >
          {setsLabel} series
        </Text>
      </VStack>
    ),
  };
}

export default createLiveActivity<WorkoutActivityProps>("WorkoutActivity", WorkoutActivity);
