import {
  buildActivityDeepLink,
  buildNextLabel,
  buildWorkoutActivityProps,
  shouldUpdateActivity,
  WorkoutActivityProps,
} from "./liveActivity";

// Mismo patrón que progressAggregation.test.ts: catálogo de prueba propio,
// definido literal dentro del factory porque jest.mock se hoistea antes que
// cualquier `const` del archivo.
jest.mock("@/constants/exercises", () => ({
  EXERCISES_CATALOG: [
    { id: "ex-1", name: "Press de Banca", body_part: "chest", equipment: "barbell", target: "pecho" },
    { id: "ex-2", name: "Aperturas", body_part: "chest", equipment: "dumbbell", target: "pecho" },
  ],
}));

const BASE_INPUT = {
  routineName: "Pecho Fuerza",
  startedAt: "2026-08-08T10:00:00.000Z",
  completedSets: 1,
  totalSets: 4,
  accentColor: "#27C8F5",
  onAccentColor: "#000000",
};

describe("buildWorkoutActivityProps — modo trabajo", () => {
  it("arma nextLabel con posición y nombre de ejercicio", () => {
    const props = buildWorkoutActivityProps({
      ...BASE_INPUT,
      restStartedAt: null,
      restEndsAt: null,
      currentStep: { exerciseId: "ex-1", positionInExercise: 2, totalInExercise: 4 },
      restTarget: null,
    });

    expect(props.nextLabel).toBe("Serie 2 de 4 · Press de Banca");
    expect(props.restEndsAt).toBeNull();
    expect(props.startedAt).toBe(new Date(BASE_INPUT.startedAt).getTime());
  });

  it("nextLabel queda vacío si no hay serie actual (sin steps)", () => {
    const props = buildWorkoutActivityProps({
      ...BASE_INPUT,
      restStartedAt: null,
      restEndsAt: null,
      currentStep: null,
      restTarget: null,
    });

    expect(props.nextLabel).toBe("");
  });
});

describe("buildWorkoutActivityProps — modo descanso", () => {
  it('"Siguiente: Serie N de X" cuando el objetivo es el mismo ejercicio', () => {
    const props = buildWorkoutActivityProps({
      ...BASE_INPUT,
      restStartedAt: 1000,
      restEndsAt: 1060000,
      currentStep: { exerciseId: "ex-1", positionInExercise: 2, totalInExercise: 4 },
      restTarget: { exerciseId: "ex-1", setNumber: 3, originExerciseId: "ex-1" },
    });

    expect(props.nextLabel).toBe("Siguiente: Serie 3 de Press de Banca");
  });

  it('"Sigue: X" cuando el objetivo es un ejercicio distinto al que originó el descanso', () => {
    const props = buildWorkoutActivityProps({
      ...BASE_INPUT,
      restStartedAt: 1000,
      restEndsAt: 1060000,
      currentStep: { exerciseId: "ex-1", positionInExercise: 4, totalInExercise: 4 },
      restTarget: { exerciseId: "ex-2", setNumber: 1, originExerciseId: "ex-1" },
    });

    expect(props.nextLabel).toBe("Sigue: Aperturas");
  });

  it('"Última serie del entrenamiento" cuando no hay restTarget (targetStepId null)', () => {
    const props = buildWorkoutActivityProps({
      ...BASE_INPUT,
      restStartedAt: 1000,
      restEndsAt: 1060000,
      currentStep: { exerciseId: "ex-1", positionInExercise: 4, totalInExercise: 4 },
      restTarget: null,
    });

    expect(props.nextLabel).toBe("Última serie del entrenamiento");
  });
});

describe("buildNextLabel — plantillas legacy (ejercicio fuera de catálogo)", () => {
  it("cae al fallback 'Ejercicio' en modo trabajo sin tronar", () => {
    const label = buildNextLabel({
      isResting: false,
      currentStep: { exerciseId: "ex-borrado", positionInExercise: 1, totalInExercise: 1 },
      restTarget: null,
    });

    expect(label).toBe("Serie 1 de 1 · Ejercicio");
  });

  it("cae al fallback 'Ejercicio' en modo descanso sin tronar", () => {
    const label = buildNextLabel({
      isResting: true,
      currentStep: null,
      restTarget: { exerciseId: "ex-borrado", setNumber: 1, originExerciseId: "ex-borrado" },
    });

    expect(label).toBe("Siguiente: Serie 1 de Ejercicio");
  });
});

describe("shouldUpdateActivity", () => {
  const props: WorkoutActivityProps = {
    startedAt: 1000,
    restStartedAt: null,
    restEndsAt: null,
    routineName: "Pecho Fuerza",
    nextLabel: "Serie 1 de 4 · Press de Banca",
    completedSets: 0,
    totalSets: 4,
    accentColor: "#27C8F5",
    onAccentColor: "#000000",
  };

  it("true cuando no hay activity previa (primer start)", () => {
    expect(shouldUpdateActivity(null, props)).toBe(true);
  });

  it("false en un tick puro — mismas props, nada cambió", () => {
    const sameProps = { ...props };
    expect(shouldUpdateActivity(props, sameProps)).toBe(false);
  });

  it("true en una transición real — cambia el modo (empieza el descanso)", () => {
    const resting: WorkoutActivityProps = {
      ...props,
      restStartedAt: 2000,
      restEndsAt: 2060000,
      nextLabel: "Siguiente: Serie 2 de Press de Banca",
    };
    expect(shouldUpdateActivity(props, resting)).toBe(true);
  });

  it("true cuando cambia solo el color de acento", () => {
    const recolored: WorkoutActivityProps = { ...props, accentColor: "#FF0000" };
    expect(shouldUpdateActivity(props, recolored)).toBe(true);
  });
});

describe("buildActivityDeepLink", () => {
  it("arma el deep link con el sessionId", () => {
    expect(buildActivityDeepLink("session-123")).toBe(
      "gymapp:///workout/active?sessionId=session-123"
    );
  });
});
