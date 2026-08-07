import { localStore } from "@/database/localStore";
import {
  addExerciseToSession,
  addSessionSet,
  createWorkoutSession,
  deleteSessionSet,
  discardWorkoutSession,
  finishWorkoutSession,
  findIncompleteSession,
  loadWorkoutData,
} from "./workoutSession";
import { RoutineTemplate, StudentProgram, WorkoutSession } from "@/interfaces/workout";

// Mockeamos localStore (MMKV) con un Map en memoria — estas funciones se
// prueban por su lógica de lectura/escritura del "arreglo completo", no por
// el comportamiento real de MMKV (eso ya lo cubre react-native-mmkv).
// `mockMemory` (prefijo `mock`) es el único nombre externo permitido dentro
// del factory de jest.mock por las reglas de hoisting de Jest.
const mockMemory = new Map<string, string>();

jest.mock("@/database/localStore", () => ({
  localStore: {
    set: jest.fn((key: string, value: any) => {
      mockMemory.set(key, typeof value === "object" ? JSON.stringify(value) : value);
    }),
    getObject: jest.fn((key: string) => {
      const raw = mockMemory.get(key);
      return raw ? JSON.parse(raw) : null;
    }),
    getString: jest.fn((key: string) => mockMemory.get(key)),
    delete: jest.fn((key: string) => mockMemory.delete(key)),
    clearAll: jest.fn(() => mockMemory.clear()),
  },
}));

const template: RoutineTemplate = {
  id: "tmpl-1",
  professional_id: "coach-1",
  name: "Torso",
  exercises: [
    {
      id: "tex-1",
      exercise_id: "ex-bench",
      name: "Press de Banca",
      order_position: 1,
      sets: [
        { id: "s1", set_number: 1, type: "normal", target_reps: "10", target_rpe: 8 },
        { id: "s2", set_number: 2, type: "normal", target_reps: "10", target_rpe: 8 },
      ],
    },
  ],
};

const legacyTemplate: RoutineTemplate = {
  id: "tmpl-legacy",
  professional_id: "coach-1",
  name: "Legacy Push",
  exercises: [
    {
      // Sin `id` ni `sets[]` — solo campos de compatibilidad.
      exercise_id: "ex-press",
      name: "Press Militar",
      order_position: 1,
      sets: [],
      target_sets: 3,
      target_reps: "8-10",
      target_rpe: 7,
    } as any,
  ],
};

// `createWorkoutSession` deriva su id de `Date.now()` — sin esto, dos
// llamadas en el mismo test dentro del mismo milisegundo colisionan.
let dateNowSpy: jest.SpyInstance;
let fakeNow = 1_700_000_000_000;

beforeEach(() => {
  mockMemory.clear();
  jest.clearAllMocks();
  fakeNow = 1_700_000_000_000;
  dateNowSpy = jest.spyOn(Date, "now").mockImplementation(() => fakeNow++);
});

afterEach(() => {
  dateNowSpy.mockRestore();
});

describe("createWorkoutSession", () => {
  it("crea sesión + ejercicios + series a partir de una plantilla granular", () => {
    const sessionId = createWorkoutSession("student-1", template);

    const { session, groups } = loadWorkoutData(sessionId);
    expect(session).toBeDefined();
    expect(session?.student_id).toBe("student-1");
    expect(session?.template_id).toBe("tmpl-1");
    expect(groups).toHaveLength(1);
    expect(groups[0].sets).toHaveLength(2);
    expect(groups[0].sets[0].planned_reps).toBe("10");
  });

  it("sintetiza series para plantillas legacy sin sets[]", () => {
    const sessionId = createWorkoutSession("student-1", legacyTemplate);
    const { groups } = loadWorkoutData(sessionId);

    expect(groups).toHaveLength(1);
    expect(groups[0].sets).toHaveLength(3);
    expect(groups[0].sets.every((s) => s.planned_reps === "8-10")).toBe(true);
  });

  it("acumula sesiones existentes en vez de sobrescribirlas", () => {
    createWorkoutSession("student-1", template);
    createWorkoutSession("student-2", template);

    const all = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
    expect(all).toHaveLength(2);
  });
});

describe("findIncompleteSession", () => {
  it("encuentra la sesión sin completed_at de ese alumno", () => {
    const sessionId = createWorkoutSession("student-1", template);
    const found = findIncompleteSession("student-1");
    expect(found?.id).toBe(sessionId);
  });

  it("devuelve undefined si no hay sesión pendiente", () => {
    expect(findIncompleteSession("student-nobody")).toBeUndefined();
  });

  it("ignora sesiones ya completadas", () => {
    const sessionId = createWorkoutSession("student-1", template);
    finishWorkoutSession(sessionId);
    expect(findIncompleteSession("student-1")).toBeUndefined();
  });
});

describe("finishWorkoutSession", () => {
  it("marca completed_at y avanza current_position del programa activo", () => {
    const sessionId = createWorkoutSession("student-1", template);
    const program: StudentProgram = {
      id: "prog-1",
      student_id: "student-1",
      professional_id: "coach-1",
      name: "Fuerza",
      is_active: true,
      current_position: 0,
      created_at: new Date().toISOString(),
    };
    localStore.set("student_programs", [program]);

    finishWorkoutSession(sessionId);

    const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
    expect(sessions[0].completed_at).toBeDefined();

    const programs = localStore.getObject<StudentProgram[]>("student_programs") || [];
    expect(programs[0].current_position).toBe(1);
  });

  it("no falla si la sesión no existe", () => {
    expect(() => finishWorkoutSession("nope")).not.toThrow();
  });
});

describe("addSessionSet / deleteSessionSet", () => {
  it("agrega una serie extra numerada tras la última del ejercicio", () => {
    const sessionId = createWorkoutSession("student-1", template);
    const { groups } = loadWorkoutData(sessionId);
    const sessionExerciseId = groups[0].sessionExercise.id;

    const newSet = addSessionSet(sessionExerciseId);
    expect(newSet.set_number).toBe(3);
    expect(newSet.is_extra).toBe(true);
  });

  it("borra una serie extra sin afectar al ejercicio si quedan hermanas", () => {
    const sessionId = createWorkoutSession("student-1", template);
    const { groups } = loadWorkoutData(sessionId);
    const sessionExerciseId = groups[0].sessionExercise.id;
    const extra = addSessionSet(sessionExerciseId);

    deleteSessionSet(extra.id);

    const { groups: after } = loadWorkoutData(sessionId);
    expect(after[0].sets.find((s) => s.id === extra.id)).toBeUndefined();
    expect(after).toHaveLength(1); // el ejercicio sigue porque quedan 2 series de plantilla
  });

  it("borra el ejercicio si se elimina su última serie", () => {
    const sessionId = createWorkoutSession("student-1", {
      ...template,
      exercises: [
        {
          id: "tex-solo",
          exercise_id: "ex-curl",
          name: "Curl",
          order_position: 1,
          sets: [{ id: "s1", set_number: 1, type: "normal", target_reps: "10" }],
        },
      ],
    });
    const { groups } = loadWorkoutData(sessionId);
    const onlySet = groups[0].sets[0];

    deleteSessionSet(onlySet.id);

    const { groups: after } = loadWorkoutData(sessionId);
    expect(after).toHaveLength(0);
  });
});

describe("addExerciseToSession", () => {
  it("agrega ejercicio con order_position al final y una serie extra inicial", () => {
    const sessionId = createWorkoutSession("student-1", template);
    const { sessionExercise, initialSet } = addExerciseToSession(sessionId, "ex-new");

    expect(sessionExercise.order_position).toBe(2);
    expect(initialSet.is_extra).toBe(true);
    expect(initialSet.set_number).toBe(1);
  });
});

describe("discardWorkoutSession", () => {
  it("borra sesión, ejercicios y series por completo", () => {
    const sessionId = createWorkoutSession("student-1", template);

    discardWorkoutSession(sessionId);

    const { session, groups } = loadWorkoutData(sessionId);
    expect(session).toBeUndefined();
    expect(groups).toHaveLength(0);
  });

  it("no toca sesiones de otros alumnos", () => {
    const sessionId = createWorkoutSession("student-1", template);
    const otherId = createWorkoutSession("student-2", template);

    discardWorkoutSession(sessionId);

    const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
    expect(sessions.map((s) => s.id)).toEqual([otherId]);
  });
});
