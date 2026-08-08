import {
  applyProgressionTargets,
  bumpProgressionAfterSession,
  computeCap,
  computeTargetForSet,
  getCappedProgressions,
  getRule,
  getRuleStatus,
  isDueForIncrement,
  loadProgressionRules,
  roundToPlate,
  suggestAnchorWeight,
  supportsProgression,
  upsertRule,
} from "./progression";
import { StudentRelation } from "@/interfaces/user";
import {
  ProgressionRule,
  SessionExercise,
  SessionSet,
  WorkoutSession,
} from "@/interfaces/workout";

// Mismo scaffold que coachDashboard.test.ts / progressAggregation.test.ts:
// localStore (MMKV) mockeado con un Map en memoria. STUDENTS_ROSTER y
// EXERCISES_CATALOG no se mockean — son constantes fijas del repo
// (student-1 = Ana Morales, ex-1 = Press de Banca con Barra).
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
});

const NOW = new Date("2026-08-08T12:00:00Z");

function rule(overrides: Partial<ProgressionRule> = {}): ProgressionRule {
  return {
    id: "rule-1",
    student_id: "student-1",
    template_id: "template-1",
    exercise_id: "ex-1",
    increment_mode: "absolute",
    increment_value: 2.5,
    cadence: "weekly",
    limit_mode: "absolute",
    limit_value: 10,
    anchor_weight: 65,
    last_increment_at: "2026-08-01T10:00:00Z",
    created_at: "2026-08-01T10:00:00Z",
    ...overrides,
  };
}

// Siembra una sesión completada de `student-1` con `ex-1` y los pesos dados,
// una serie por peso. Es el "lo que levantó la vez pasada" del motor.
function seedCompletedSession(
  weights: number[],
  options: { completedAt?: string; exerciseId?: string; warmupFirst?: boolean } = {}
) {
  const completedAt = options.completedAt ?? "2026-08-01T11:00:00Z";
  const exerciseId = options.exerciseId ?? "ex-1";
  const sessionId = `session-${completedAt}`;

  const sessions = JSON.parse(mockMemory.get("workout_sessions") ?? "[]") as WorkoutSession[];
  const exercises = JSON.parse(mockMemory.get("session_exercises") ?? "[]") as SessionExercise[];
  const sets = JSON.parse(mockMemory.get("session_sets") ?? "[]") as SessionSet[];

  sessions.push({
    id: sessionId,
    student_id: "student-1",
    client_uuid: `uuid-${sessionId}`,
    name: "Pecho",
    started_at: completedAt,
    completed_at: completedAt,
    is_synced: false,
    created_at: completedAt,
  });

  const sessionExerciseId = `sex-${sessionId}`;
  exercises.push({
    id: sessionExerciseId,
    session_id: sessionId,
    exercise_id: exerciseId,
    order_position: 1,
  });

  weights.forEach((weight, idx) => {
    sets.push({
      id: `sset-${sessionId}-${idx}`,
      session_exercise_id: sessionExerciseId,
      set_number: idx + 1,
      set_type: options.warmupFirst && idx === 0 ? "warmup" : "normal",
      actual_weight: weight,
      actual_reps: 10,
      is_completed: true,
      created_at: completedAt,
    });
  });

  mockMemory.set("workout_sessions", JSON.stringify(sessions));
  mockMemory.set("session_exercises", JSON.stringify(exercises));
  mockMemory.set("session_sets", JSON.stringify(sets));
}

function seedRelation(autoProgression: boolean) {
  const relations: StudentRelation[] = [
    {
      id: "relation-1",
      student_id: "student-1",
      professional_id: "coach-1",
      status: "active",
      payment_method: "digital",
      auto_progression: autoProgression,
      created_at: "2026-06-01T10:00:00Z",
    },
  ];
  mockMemory.set("student_relations", JSON.stringify(relations));
}

describe("roundToPlate", () => {
  it("redondea al múltiplo de 2.5 más cercano", () => {
    expect(roundToPlate(68.75)).toBe(70);
    expect(roundToPlate(61.2)).toBe(60);
  });

  it("deja intactos los valores que ya son múltiplos de 2.5", () => {
    expect(roundToPlate(60)).toBe(60);
    expect(roundToPlate(62.5)).toBe(62.5);
  });

  it("redondea hacia abajo cuando está más cerca del escalón inferior", () => {
    expect(roundToPlate(61)).toBe(60);
    expect(roundToPlate(63.7)).toBe(62.5);
  });
});

describe("computeCap", () => {
  it("suma los kg del límite al ancla en modo absoluto", () => {
    expect(computeCap(rule({ anchor_weight: 65, limit_mode: "absolute", limit_value: 10 }))).toBe(75);
  });

  it("aplica el porcentaje sobre el ancla en modo porcentual", () => {
    // El ejemplo original de Ernesto: PR 100kg + 20% = tope 120kg.
    expect(computeCap(rule({ anchor_weight: 100, limit_mode: "percent", limit_value: 20 }))).toBe(120);
  });

  it("redondea el tope al escalón de disco", () => {
    // 63 * 1.1 = 69.3 -> 70
    expect(computeCap(rule({ anchor_weight: 63, limit_mode: "percent", limit_value: 10 }))).toBe(70);
  });
});

describe("isDueForIncrement", () => {
  it("no autoriza subir antes de que se cumpla la cadencia", () => {
    // 3 días desde el último incremento, cadencia semanal.
    const r = rule({ last_increment_at: "2026-08-05T12:00:00Z", cadence: "weekly" });
    expect(isDueForIncrement(r, NOW)).toBe(false);
  });

  it("autoriza subir exactamente al cumplirse la cadencia", () => {
    const r = rule({ last_increment_at: "2026-08-01T12:00:00Z", cadence: "weekly" });
    expect(isDueForIncrement(r, NOW)).toBe(true);
  });

  it("respeta las tres cadencias", () => {
    const at = "2026-07-25T12:00:00Z"; // 14 días antes de NOW
    expect(isDueForIncrement(rule({ last_increment_at: at, cadence: "weekly" }), NOW)).toBe(true);
    expect(isDueForIncrement(rule({ last_increment_at: at, cadence: "biweekly" }), NOW)).toBe(true);
    expect(isDueForIncrement(rule({ last_increment_at: at, cadence: "monthly" }), NOW)).toBe(false);
  });
});

describe("computeTargetForSet", () => {
  it("suma los kg del incremento cuando toca subir", () => {
    expect(computeTargetForSet(rule(), 60, NOW)).toBe(62.5);
  });

  it("mantiene el peso anterior cuando todavía no toca subir", () => {
    const r = rule({ last_increment_at: "2026-08-06T12:00:00Z" }); // 2 días
    expect(computeTargetForSet(r, 60, NOW)).toBe(60);
  });

  it("aplica el incremento porcentual sobre el último peso real, redondeado", () => {
    // 62.5 + 10% = 68.75 -> 70
    const r = rule({ increment_mode: "percent", increment_value: 10, limit_value: 100 });
    expect(computeTargetForSet(r, 62.5, NOW)).toBe(70);
  });

  it("nunca supera el tope, aunque el incremento lo pase de largo", () => {
    // Ancla 65 + 10 = tope 75. Desde 74 con +2.5 daría 76.5.
    expect(computeTargetForSet(rule(), 74, NOW)).toBe(75);
  });

  it("se queda clavado en el tope una vez alcanzado", () => {
    expect(computeTargetForSet(rule(), 75, NOW)).toBe(75);
  });
});

describe("getRuleStatus", () => {
  it("deja currentTarget en null si el alumno nunca entrenó ese ejercicio", () => {
    const status = getRuleStatus(rule(), NOW);
    expect(status.previousWeight).toBeNull();
    expect(status.currentTarget).toBeNull();
    expect(status.isCapped).toBe(false);
  });

  it("toma como base el peso más pesado de la última sesión", () => {
    // La sesión real de Ana que ya vive en el simulador: 60 / 65 / 55.
    seedCompletedSession([60, 65, 55]);
    const status = getRuleStatus(rule(), NOW);
    expect(status.previousWeight).toBe(65);
    expect(status.currentTarget).toBe(67.5);
    expect(status.cap).toBe(75);
    expect(status.isCapped).toBe(false);
  });

  it("ignora las sesiones viejas y usa solo la más reciente", () => {
    seedCompletedSession([60], { completedAt: "2026-07-01T11:00:00Z" });
    seedCompletedSession([80], { completedAt: "2026-08-01T11:00:00Z" });
    expect(getRuleStatus(rule({ anchor_weight: 80 }), NOW).previousWeight).toBe(80);
  });

  it("marca isCapped cuando el objetivo llega al tope", () => {
    seedCompletedSession([75]);
    const status = getRuleStatus(rule(), NOW);
    expect(status.currentTarget).toBe(75);
    expect(status.isCapped).toBe(true);
  });

  it("no considera el calentamiento como peso base", () => {
    // El calentamiento de 100kg es un dato absurdo a propósito: si se colara,
    // previousWeight sería 100 en vez de 60.
    seedCompletedSession([100, 60], { warmupFirst: true });
    expect(getRuleStatus(rule(), NOW).previousWeight).toBe(60);
  });
});

describe("applyProgressionTargets", () => {
  const exerciseIdBySessionExerciseId = new Map([["sex-new", "ex-1"]]);

  function newSets(): SessionSet[] {
    return [1, 2, 3].map((n) => ({
      id: `sset-new-${n}`,
      session_exercise_id: "sex-new",
      set_number: n,
      set_type: "normal" as const,
      is_completed: false,
      created_at: NOW.toISOString(),
    }));
  }

  it("no toca nada si el master switch del alumno está apagado", () => {
    seedRelation(false);
    seedCompletedSession([60, 65, 55]);
    upsertRule(rule());

    const result = applyProgressionTargets(
      "student-1",
      "template-1",
      newSets(),
      exerciseIdBySessionExerciseId,
      NOW
    );
    expect(result.every((s) => s.planned_weight === undefined)).toBe(true);
  });

  it("preserva la forma de la sesión anterior, serie por serie", () => {
    seedRelation(true);
    seedCompletedSession([60, 65, 55]);
    upsertRule(rule());

    const result = applyProgressionTargets(
      "student-1",
      "template-1",
      newSets(),
      exerciseIdBySessionExerciseId,
      NOW
    );
    // 60/65/55 no se aplana: cada serie sube su propio escalón.
    expect(result.map((s) => s.planned_weight)).toEqual([62.5, 67.5, 57.5]);
  });

  it("usa el peso más pesado como base para una serie que la vez pasada no existía", () => {
    seedRelation(true);
    seedCompletedSession([60, 65]); // solo 2 series la vez pasada
    upsertRule(rule());

    const result = applyProgressionTargets(
      "student-1",
      "template-1",
      newSets(), // ahora son 3
      exerciseIdBySessionExerciseId,
      NOW
    );
    expect(result[2].planned_weight).toBe(67.5); // 65 (máximo) + 2.5
  });

  it("no pone objetivo si el alumno no tiene historial de ese ejercicio", () => {
    seedRelation(true);
    upsertRule(rule());

    const result = applyProgressionTargets(
      "student-1",
      "template-1",
      newSets(),
      exerciseIdBySessionExerciseId,
      NOW
    );
    expect(result.every((s) => s.planned_weight === undefined)).toBe(true);
  });

  it("deja el calentamiento sin objetivo", () => {
    seedRelation(true);
    seedCompletedSession([60, 65, 55]);
    upsertRule(rule());

    const sets = newSets();
    sets[0] = { ...sets[0], set_type: "warmup" };

    const result = applyProgressionTargets(
      "student-1",
      "template-1",
      sets,
      exerciseIdBySessionExerciseId,
      NOW
    );
    expect(result[0].planned_weight).toBeUndefined();
    expect(result[1].planned_weight).toBe(67.5);
  });

  it("ignora reglas de otra rutina", () => {
    seedRelation(true);
    seedCompletedSession([60]);
    upsertRule(rule({ template_id: "template-OTRA" }));

    const result = applyProgressionTargets(
      "student-1",
      "template-1",
      newSets(),
      exerciseIdBySessionExerciseId,
      NOW
    );
    expect(result.every((s) => s.planned_weight === undefined)).toBe(true);
  });
});

describe("bumpProgressionAfterSession", () => {
  it("consume el escalón cuando la cadencia se cumplía al arrancar la sesión", () => {
    upsertRule(rule({ last_increment_at: "2026-08-01T10:00:00Z" }));

    bumpProgressionAfterSession(
      "student-1",
      ["ex-1"],
      "2026-08-08T10:00:00Z", // 7 días después: tocaba
      "2026-08-08T11:00:00Z"
    );

    expect(loadProgressionRules()[0].last_increment_at).toBe("2026-08-08T11:00:00Z");
  });

  it("no consume el escalón si no tocaba subir al arrancar", () => {
    upsertRule(rule({ last_increment_at: "2026-08-06T10:00:00Z" }));

    bumpProgressionAfterSession(
      "student-1",
      ["ex-1"],
      "2026-08-08T10:00:00Z", // 2 días después: no tocaba
      "2026-08-08T11:00:00Z"
    );

    expect(loadProgressionRules()[0].last_increment_at).toBe("2026-08-06T10:00:00Z");
  });

  it("no toca reglas de ejercicios que no se entrenaron en la sesión", () => {
    upsertRule(rule({ id: "rule-1", exercise_id: "ex-1" }));
    upsertRule(rule({ id: "rule-2", exercise_id: "ex-3" }));

    bumpProgressionAfterSession(
      "student-1",
      ["ex-1"],
      "2026-08-08T10:00:00Z",
      "2026-08-08T11:00:00Z"
    );

    const rules = loadProgressionRules();
    expect(rules.find((r) => r.exercise_id === "ex-1")!.last_increment_at).toBe(
      "2026-08-08T11:00:00Z"
    );
    expect(rules.find((r) => r.exercise_id === "ex-3")!.last_increment_at).toBe(
      "2026-08-01T10:00:00Z"
    );
  });

  it("dos sesiones en la misma semana solo consumen un escalón", () => {
    upsertRule(rule({ last_increment_at: "2026-08-01T10:00:00Z" }));

    bumpProgressionAfterSession("student-1", ["ex-1"], "2026-08-08T10:00:00Z", "2026-08-08T11:00:00Z");
    bumpProgressionAfterSession("student-1", ["ex-1"], "2026-08-09T10:00:00Z", "2026-08-09T11:00:00Z");

    // La segunda sesión cae 1 día después del incremento: no vuelve a subir.
    expect(loadProgressionRules()[0].last_increment_at).toBe("2026-08-08T11:00:00Z");
  });
});

describe("upsertRule", () => {
  it("reemplaza en vez de duplicar la regla de la misma combinación", () => {
    upsertRule(rule({ increment_value: 2.5 }));
    upsertRule(rule({ id: "rule-otro-id", increment_value: 5 }));

    const rules = loadProgressionRules();
    expect(rules).toHaveLength(1);
    expect(rules[0].increment_value).toBe(5);
  });

  it("permite reglas distintas del mismo ejercicio en rutinas distintas", () => {
    upsertRule(rule({ id: "rule-a", template_id: "template-1" }));
    upsertRule(rule({ id: "rule-b", template_id: "template-2" }));

    expect(loadProgressionRules()).toHaveLength(2);
    expect(getRule("student-1", "template-2", "ex-1")!.id).toBe("rule-b");
  });
});

describe("getCappedProgressions", () => {
  it("lista las reglas que llegaron al tope", () => {
    seedRelation(true);
    seedCompletedSession([75]); // tope de la regla base es 75
    upsertRule(rule());

    const capped = getCappedProgressions(NOW);
    expect(capped).toHaveLength(1);
    expect(capped[0].studentName).toBe("Ana Morales");
    expect(capped[0].exerciseName).toBe("Press de Banca con Barra");
    expect(capped[0].cap).toBe(75);
  });

  it("no lista reglas que todavía tienen margen", () => {
    seedRelation(true);
    seedCompletedSession([60]);
    upsertRule(rule());
    expect(getCappedProgressions(NOW)).toHaveLength(0);
  });

  it("no alerta de un alumno con el master switch apagado", () => {
    seedRelation(false);
    seedCompletedSession([75]);
    upsertRule(rule());
    expect(getCappedProgressions(NOW)).toHaveLength(0);
  });
});

describe("suggestAnchorWeight", () => {
  it("propone el PR de peso máximo del alumno", () => {
    seedCompletedSession([60, 65, 55]);
    expect(suggestAnchorWeight("student-1", "ex-1")).toBe(65);
  });

  it("devuelve null si no hay historial de dónde sacarlo", () => {
    expect(suggestAnchorWeight("student-1", "ex-1")).toBeNull();
  });
});

describe("supportsProgression", () => {
  it("acepta los ejercicios de peso × reps (default del catálogo)", () => {
    expect(supportsProgression("ex-1")).toBe(true);
  });
});
