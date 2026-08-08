import { localStore } from "@/database/localStore";
import {
  estimate1RM,
  getLoadEvolutionForExercise,
  getPersonalRecordHistory,
  getPersonalRecords,
  getSessionHistory,
} from "./progressAggregation";
import { SessionExercise, SessionSet, WorkoutSession } from "@/interfaces/workout";

// Catálogo de prueba propio: el catálogo real (src/constants/exercises.ts) no
// tiene ejercicios "duration"/"distance" todavía, y estas pruebas no deben
// depender de cómo evolucione el catálogo de producción. El arreglo se define
// literal dentro del factory (no como variable externa) porque jest.mock se
// hoistea antes que cualquier `const` del archivo.
jest.mock("@/constants/exercises", () => ({
  EXERCISES_CATALOG: [
    { id: "ex-1", name: "Press de Banca", body_part: "chest", equipment: "barbell", target: "pecho" },
    { id: "ex-2", name: "Aperturas", body_part: "chest", equipment: "dumbbell", target: "pecho" },
    {
      id: "ex-6",
      name: "Dominadas",
      body_part: "back",
      equipment: "bodyweight",
      target: "espalda",
      tracking_type: "bodyweight_assisted",
    },
    {
      id: "ex-plank",
      name: "Plancha",
      body_part: "core",
      equipment: "bodyweight",
      target: "core",
      tracking_type: "duration",
    },
  ],
}));

// Mismo scaffold que workoutSession.test.ts: mockeamos localStore (MMKV) con
// un Map en memoria, estas funciones se prueban por su lógica de agregación,
// no por el comportamiento real de MMKV.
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

beforeEach(() => {
  mockMemory.clear();
  jest.clearAllMocks();
});

function seedSession(session: WorkoutSession) {
  const sessions = localStore.getObject<WorkoutSession[]>("workout_sessions") || [];
  localStore.set("workout_sessions", [...sessions, session]);
}

function seedExercise(exercise: SessionExercise) {
  const exercises = localStore.getObject<SessionExercise[]>("session_exercises") || [];
  localStore.set("session_exercises", [...exercises, exercise]);
}

function seedSet(set: SessionSet) {
  const sets = localStore.getObject<SessionSet[]>("session_sets") || [];
  localStore.set("session_sets", [...sets, set]);
}

function makeSession(overrides: Partial<WorkoutSession> = {}): WorkoutSession {
  return {
    id: "session-1",
    student_id: "student-1",
    client_uuid: "uuid-1",
    name: "Torso",
    started_at: "2026-01-01T10:00:00Z",
    completed_at: "2026-01-01T11:00:00Z",
    is_synced: false,
    created_at: "2026-01-01T10:00:00Z",
    ...overrides,
  };
}

function makeSet(overrides: Partial<SessionSet> = {}): SessionSet {
  return {
    id: `set-${Math.random().toString(36).slice(2, 8)}`,
    session_exercise_id: "sex-1",
    set_number: 1,
    set_type: "normal",
    is_completed: true,
    created_at: "2026-01-01T10:00:00Z",
    ...overrides,
  };
}

// Ex-1 = Press de Banca con Barra en EXERCISES_CATALOG (weight_reps por defecto).
// Ex-6 = Dominadas, tracking_type "bodyweight_assisted" en el catálogo.
const BENCH = "ex-1";
const PULL_UPS = "ex-6";

describe("estimate1RM", () => {
  it("aplica la fórmula de Epley", () => {
    expect(estimate1RM(100, 5)).toBeCloseTo(100 * (1 + 5 / 30));
  });

  it("no truena con 0 reps", () => {
    expect(estimate1RM(100, 0)).toBe(100);
  });
});

describe("getSessionHistory", () => {
  it("devuelve vacío sin sesiones", () => {
    expect(getSessionHistory("student-1")).toEqual([]);
  });

  it("cuenta ejercicios y series de una sesión completada", () => {
    seedSession(makeSession({ id: "s1", completed_at: "2026-01-01T11:00:00Z" }));
    seedExercise({ id: "sex-a", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedExercise({ id: "sex-b", session_id: "s1", exercise_id: "ex-2", order_position: 2 });
    for (let i = 1; i <= 3; i++) {
      seedSet(makeSet({ session_exercise_id: "sex-a", set_number: i, actual_weight: 60, actual_reps: 10 }));
      seedSet(makeSet({ session_exercise_id: "sex-b", set_number: i, actual_weight: 20, actual_reps: 12 }));
    }

    const [entry] = getSessionHistory("student-1");
    expect(entry.exerciseCount).toBe(2);
    expect(entry.totalSets).toBe(6);
  });

  it("excluye series de calentamiento y no completadas del conteo", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-a", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-a", set_number: 1, set_type: "warmup", actual_weight: 40, actual_reps: 10 }));
    seedSet(makeSet({ session_exercise_id: "sex-a", set_number: 2, is_completed: false, actual_weight: 60, actual_reps: 10 }));
    seedSet(makeSet({ session_exercise_id: "sex-a", set_number: 3, actual_weight: 60, actual_reps: 10 }));

    const [entry] = getSessionHistory("student-1");
    expect(entry.totalSets).toBe(1);
  });

  it("ordena descendente por fecha de finalización", () => {
    seedSession(makeSession({ id: "s1", completed_at: "2026-01-01T11:00:00Z" }));
    seedSession(makeSession({ id: "s2", completed_at: "2026-01-05T11:00:00Z" }));

    const history = getSessionHistory("student-1");
    expect(history.map((h) => h.sessionId)).toEqual(["s2", "s1"]);
  });

  it("excluye sesiones de otro alumno", () => {
    seedSession(makeSession({ id: "s1", student_id: "student-2" }));
    expect(getSessionHistory("student-1")).toEqual([]);
  });

  it("excluye sesiones sin completed_at", () => {
    seedSession(makeSession({ id: "s1", completed_at: undefined }));
    expect(getSessionHistory("student-1")).toEqual([]);
  });

  it("incluye sesiones freestyle marcadas", () => {
    seedSession(makeSession({ id: "s1", is_freestyle: true }));
    const [entry] = getSessionHistory("student-1");
    expect(entry.isFreestyle).toBe(true);
  });

  it("suma volumen solo de ejercicios weight_reps, sin NaN en otros tipos", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-a", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedExercise({ id: "sex-b", session_id: "s1", exercise_id: PULL_UPS, order_position: 2 });
    seedSet(makeSet({ session_exercise_id: "sex-a", actual_weight: 60, actual_reps: 10 }));
    seedSet(makeSet({ session_exercise_id: "sex-b", actual_reps: 8, assist_weight: -10 }));

    const [entry] = getSessionHistory("student-1");
    expect(entry.totalVolumeKg).toBe(600);
    expect(Number.isNaN(entry.totalVolumeKg)).toBe(false);
  });
});

describe("getPersonalRecords", () => {
  it("calcula max_weight, est_1rm y volumen de forma independiente", () => {
    seedSession(makeSession({ id: "s1", completed_at: "2026-01-01T11:00:00Z" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", set_number: 1, actual_weight: 80, actual_reps: 5 }));

    seedSession(makeSession({ id: "s2", completed_at: "2026-01-08T11:00:00Z" }));
    seedExercise({ id: "sex-2", session_id: "s2", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-2", set_number: 1, actual_weight: 60, actual_reps: 10 }));
    seedSet(makeSet({ session_exercise_id: "sex-2", set_number: 2, actual_weight: 60, actual_reps: 10 }));
    seedSet(makeSet({ session_exercise_id: "sex-2", set_number: 3, actual_weight: 60, actual_reps: 10 }));

    const records = getPersonalRecords("student-1");
    const byType = Object.fromEntries(records.map((r) => [r.prType, r]));

    // max_weight sigue vigente en s1 (80 > 60).
    expect(byType.max_weight.value).toBe(80);
    expect(byType.max_weight.sessionId).toBe("s1");

    // volume es más alto en s2 (3 series de 60x10 = 1800) que en s1 (80x5 = 400).
    expect(byType.volume.value).toBe(1800);
    expect(byType.volume.sessionId).toBe("s2");
  });

  it("un ejercicio con solo series de calentamiento no produce PR", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", set_type: "warmup", actual_weight: 40, actual_reps: 10 }));

    expect(getPersonalRecords("student-1")).toEqual([]);
  });

  it("tipos no weight_reps producen exactamente un PR 'best'", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: PULL_UPS, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", actual_reps: 8, assist_weight: -20 }));

    const records = getPersonalRecords("student-1");
    expect(records).toHaveLength(1);
    expect(records[0].prType).toBe("best");
    expect(records[0].value).toBe(8);
  });

  it("bodyweight_assisted ignora el nivel de assist_weight al comparar", () => {
    seedSession(makeSession({ id: "s1", completed_at: "2026-01-01T11:00:00Z" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: PULL_UPS, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", actual_reps: 8, assist_weight: -20 }));

    seedSession(makeSession({ id: "s2", completed_at: "2026-01-08T11:00:00Z" }));
    seedExercise({ id: "sex-2", session_id: "s2", exercise_id: PULL_UPS, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-2", actual_reps: 8, assist_weight: 10 }));

    const records = getPersonalRecords("student-1");
    // Mismas 8 reps en ambas sesiones a distinto nivel de asistencia -> el PR
    // no se "rompe" de nuevo, sigue en la primera sesión donde se logró.
    expect(records).toHaveLength(1);
    expect(records[0].sessionId).toBe("s1");
  });

  it("atribuye correctamente PRs de dos ejercicios distintos", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-a", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedExercise({ id: "sex-b", session_id: "s1", exercise_id: PULL_UPS, order_position: 2 });
    seedSet(makeSet({ session_exercise_id: "sex-a", actual_weight: 60, actual_reps: 10 }));
    seedSet(makeSet({ session_exercise_id: "sex-b", actual_reps: 6 }));

    const records = getPersonalRecords("student-1");
    const exerciseIds = new Set(records.map((r) => r.exerciseId));
    expect(exerciseIds).toEqual(new Set([BENCH, PULL_UPS]));
  });
});

describe("getPersonalRecordHistory", () => {
  it("solo agrega una entrada cuando se rompe el récord vigente", () => {
    const weights = [60, 80, 70, 90];
    weights.forEach((weight, i) => {
      const sessionId = `s${i + 1}`;
      seedSession(makeSession({ id: sessionId, completed_at: `2026-01-0${i + 1}T11:00:00Z` }));
      seedExercise({ id: `sex-${i}`, session_id: sessionId, exercise_id: BENCH, order_position: 1 });
      seedSet(makeSet({ session_exercise_id: `sex-${i}`, actual_weight: weight, actual_reps: 5 }));
    });

    const history = getPersonalRecordHistory("student-1", BENCH, "max_weight");
    expect(history.map((h) => h.value)).toEqual([60, 80, 90]);
  });

  it("devuelve vacío si el alumno nunca hizo ese ejercicio", () => {
    expect(getPersonalRecordHistory("student-1", BENCH, "max_weight")).toEqual([]);
  });

  it("devuelve vacío si el prType no aplica al tracking_type del ejercicio", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: PULL_UPS, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", actual_reps: 8 }));

    expect(getPersonalRecordHistory("student-1", PULL_UPS, "volume")).toEqual([]);
  });
});

describe("getLoadEvolutionForExercise", () => {
  it("salta sesiones donde no se hizo el ejercicio, sin punto en cero", () => {
    seedSession(makeSession({ id: "s1", completed_at: "2026-01-01T11:00:00Z" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", actual_weight: 60, actual_reps: 10 }));

    seedSession(makeSession({ id: "s2", completed_at: "2026-01-05T11:00:00Z" })); // sin este ejercicio

    seedSession(makeSession({ id: "s3", completed_at: "2026-01-08T11:00:00Z" }));
    seedExercise({ id: "sex-3", session_id: "s3", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-3", actual_weight: 65, actual_reps: 10 }));

    const points = getLoadEvolutionForExercise("student-1", BENCH);
    expect(points).toHaveLength(2);
    expect(points.map((p) => p.sessionId)).toEqual(["s1", "s3"]);
  });

  it("usa el máximo de la sesión, no el último ni el promedio", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", set_number: 1, actual_weight: 80, actual_reps: 5 }));
    seedSet(makeSet({ session_exercise_id: "sex-1", set_number: 2, actual_weight: 85, actual_reps: 3 }));
    seedSet(makeSet({ session_exercise_id: "sex-1", set_number: 3, actual_weight: 82, actual_reps: 4 }));

    const [point] = getLoadEvolutionForExercise("student-1", BENCH);
    expect(point.value).toBe(85);
  });

  it("usa el campo correcto según tracking_type (duration)", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: "ex-plank", order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", actual_duration_seconds: 45 }));

    const [point] = getLoadEvolutionForExercise("student-1", "ex-plank");
    expect(point.value).toBe(45);
  });

  it("devuelve vacío si todas las series son de calentamiento o incompletas", () => {
    seedSession(makeSession({ id: "s1" }));
    seedExercise({ id: "sex-1", session_id: "s1", exercise_id: BENCH, order_position: 1 });
    seedSet(makeSet({ session_exercise_id: "sex-1", set_type: "warmup", actual_weight: 40, actual_reps: 10 }));

    expect(getLoadEvolutionForExercise("student-1", BENCH)).toEqual([]);
  });
});
