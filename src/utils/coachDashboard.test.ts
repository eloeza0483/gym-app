import { getCoachDashboardStats, getStudentActivities } from "./coachDashboard";
import { StudentRelation } from "@/interfaces/user";
import { WorkoutSession } from "@/interfaces/workout";

// Mismo scaffold que progressAggregation.test.ts: mockeamos localStore (MMKV)
// con un Map en memoria. STUDENTS_ROSTER no se mockea — es un roster fijo de
// 3 alumnos (student-1 Ana, student-2 Luis, student-3 Carla), se usa tal cual.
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

const NOW = new Date("2026-08-07T12:00:00Z");

function session(overrides: Partial<WorkoutSession>): WorkoutSession {
  return {
    id: overrides.id ?? "session-1",
    student_id: "student-1",
    client_uuid: "uuid-1",
    name: "Torso",
    started_at: "2026-08-01T10:00:00Z",
    completed_at: "2026-08-01T11:00:00Z",
    is_synced: false,
    created_at: "2026-08-01T10:00:00Z",
    ...overrides,
  };
}

function relations(overrides: Partial<StudentRelation>[]): StudentRelation[] {
  return overrides.map((r, i) => ({
    id: `relation-${i}`,
    student_id: r.student_id ?? "student-1",
    professional_id: "coach-1",
    status: r.status ?? "active",
    payment_method: r.payment_method ?? "digital",
    auto_progression: r.auto_progression ?? false,
    created_at: "2026-06-01T10:00:00Z",
  }));
}

describe("getStudentActivities", () => {
  it("marca daysSinceLastSession null y trainedThisWeek false para un alumno sin sesiones", () => {
    const [ana] = getStudentActivities(NOW);
    expect(ana.lastSessionAt).toBeNull();
    expect(ana.daysSinceLastSession).toBeNull();
    expect(ana.trainedThisWeek).toBe(false);
  });

  it("toma la sesión completada más reciente, ignorando sesiones sin completar", () => {
    mockMemory.set(
      "workout_sessions",
      JSON.stringify([
        session({ id: "s1", student_id: "student-1", completed_at: "2026-08-01T11:00:00Z" }),
        session({ id: "s2", student_id: "student-1", completed_at: "2026-08-05T11:00:00Z" }),
        session({ id: "s3", student_id: "student-1", completed_at: undefined }),
      ])
    );

    const [ana] = getStudentActivities(NOW);
    expect(ana.lastSessionAt).toBe("2026-08-05T11:00:00Z");
    expect(ana.daysSinceLastSession).toBe(2);
    expect(ana.trainedThisWeek).toBe(true);
  });

  it("trainedThisWeek es false justo en el borde de 7 días", () => {
    mockMemory.set(
      "workout_sessions",
      JSON.stringify([
        session({ student_id: "student-1", completed_at: "2026-07-31T12:00:00Z" }), // exactamente 7 días
      ])
    );

    const [ana] = getStudentActivities(NOW);
    expect(ana.daysSinceLastSession).toBe(7);
    expect(ana.trainedThisWeek).toBe(false);
  });

  it("un alumno sin relación guardada cae en status active por default", () => {
    const [ana] = getStudentActivities(NOW);
    expect(ana.status).toBe("active");
  });

  it("respeta status paused de la relación", () => {
    mockMemory.set("student_relations", JSON.stringify(relations([{ student_id: "student-1", status: "paused" }])));
    const [ana] = getStudentActivities(NOW);
    expect(ana.status).toBe("paused");
  });
});

describe("getCoachDashboardStats", () => {
  it("cuenta solo alumnos activos en activeStudentsCount", () => {
    mockMemory.set(
      "student_relations",
      JSON.stringify(relations([{ student_id: "student-3", status: "paused" }]))
    );

    const stats = getCoachDashboardStats(NOW);
    expect(stats.activeStudentsCount).toBe(2); // 3 en el roster - 1 pausado
  });

  it("needsAttention incluye alumnos activos que nunca entrenaron o llevan >= 7 días", () => {
    mockMemory.set(
      "workout_sessions",
      JSON.stringify([
        session({ student_id: "student-1", completed_at: "2026-08-06T12:00:00Z" }), // 1 día, no aplica
        session({ student_id: "student-2", completed_at: "2026-07-25T12:00:00Z" }), // 13 días, aplica
        // student-3 nunca entrenó, aplica
      ])
    );

    const stats = getCoachDashboardStats(NOW);
    const ids = stats.needsAttention.map((a) => a.studentId);
    expect(ids).toContain("student-2");
    expect(ids).toContain("student-3");
    expect(ids).not.toContain("student-1");
  });

  it("needsAttention excluye alumnos pausados aunque lleven muchos días sin entrenar", () => {
    mockMemory.set(
      "student_relations",
      JSON.stringify(relations([{ student_id: "student-2", status: "paused" }]))
    );
    mockMemory.set(
      "workout_sessions",
      JSON.stringify([session({ student_id: "student-2", completed_at: "2026-06-01T12:00:00Z" })])
    );

    const stats = getCoachDashboardStats(NOW);
    expect(stats.needsAttention.map((a) => a.studentId)).not.toContain("student-2");
  });

  it("needsAttention ordena de más días sin entrenar a menos, con 'nunca entrenó' primero", () => {
    mockMemory.set(
      "workout_sessions",
      JSON.stringify([
        session({ student_id: "student-2", completed_at: "2026-07-20T12:00:00Z" }), // 18 días
        // student-1 y student-3 nunca entrenaron -> Infinity
      ])
    );

    const stats = getCoachDashboardStats(NOW);
    const ids = stats.needsAttention.map((a) => a.studentId);
    expect(ids[0]).not.toBe("student-2");
    expect(ids[ids.length - 1]).toBe("student-2");
  });

  it("trainedThisWeekCount solo cuenta activos entrenados en los últimos 7 días", () => {
    mockMemory.set(
      "workout_sessions",
      JSON.stringify([
        session({ student_id: "student-1", completed_at: "2026-08-06T12:00:00Z" }),
        session({ student_id: "student-2", completed_at: "2026-07-25T12:00:00Z" }),
      ])
    );

    const stats = getCoachDashboardStats(NOW);
    expect(stats.trainedThisWeekCount).toBe(1);
  });
});
