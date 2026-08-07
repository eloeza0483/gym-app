import {
  addExerciseFromCatalog,
  addSet,
  cycleSetType,
  moveExercise,
  removeExercise,
  removeSet,
  toggleSuperset,
  updateRestSeconds,
  updateSetField,
} from "./templateBuilder";
import { Exercise, TemplateExercise } from "@/interfaces/workout";

const exercise: Exercise = {
  id: "ex-bench",
  name: "Press de Banca",
  body_part: "chest",
  equipment: "barbell",
  target: "chest",
};

function makeExercise(overrides: Partial<TemplateExercise> = {}): TemplateExercise {
  return {
    id: "tmpl-ex-1",
    exercise_id: "ex-bench",
    name: "Press de Banca",
    order_position: 1,
    sets: [
      { id: "s1", set_number: 1, type: "normal", target_reps: "10-12", target_rpe: 8 },
      { id: "s2", set_number: 2, type: "normal", target_reps: "10-12", target_rpe: 8 },
    ],
    ...overrides,
  };
}

describe("addExerciseFromCatalog", () => {
  it("agrega el ejercicio con 3 series normales por defecto", () => {
    const result = addExerciseFromCatalog([], exercise, () => "new-id");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("new-id");
    expect(result[0].sets).toHaveLength(3);
    expect(result[0].sets.every((s) => s.type === "normal")).toBe(true);
  });

  it("asigna order_position al final de la lista existente", () => {
    const existing = [makeExercise({ order_position: 1 })];
    const result = addExerciseFromCatalog(existing, exercise);
    expect(result[1].order_position).toBe(2);
  });

  it("no muta el arreglo original", () => {
    const existing: TemplateExercise[] = [];
    addExerciseFromCatalog(existing, exercise);
    expect(existing).toHaveLength(0);
  });
});

describe("removeExercise", () => {
  it("elimina el ejercicio y recalcula order_position del resto", () => {
    const list = [
      makeExercise({ id: "a", order_position: 1 }),
      makeExercise({ id: "b", order_position: 2 }),
      makeExercise({ id: "c", order_position: 3 }),
    ];
    const result = removeExercise(list, 0);
    expect(result.map((e) => e.id)).toEqual(["b", "c"]);
    expect(result.map((e) => e.order_position)).toEqual([1, 2]);
  });
});

describe("moveExercise", () => {
  const list = [
    makeExercise({ id: "a", order_position: 1 }),
    makeExercise({ id: "b", order_position: 2 }),
    makeExercise({ id: "c", order_position: 3 }),
  ];

  it("mueve un elemento hacia arriba", () => {
    const result = moveExercise(list, 1, "up");
    expect(result.map((e) => e.id)).toEqual(["b", "a", "c"]);
    expect(result.map((e) => e.order_position)).toEqual([1, 2, 3]);
  });

  it("mueve un elemento hacia abajo", () => {
    const result = moveExercise(list, 1, "down");
    expect(result.map((e) => e.id)).toEqual(["a", "c", "b"]);
  });

  it("no hace nada al intentar mover el primero hacia arriba", () => {
    const result = moveExercise(list, 0, "up");
    expect(result).toEqual(list);
  });

  it("no hace nada al intentar mover el último hacia abajo", () => {
    const result = moveExercise(list, 2, "down");
    expect(result).toEqual(list);
  });
});

describe("addSet", () => {
  it("agrega una serie copiando tipo/reps/rpe de la última", () => {
    const list = [
      makeExercise({
        sets: [{ id: "s1", set_number: 1, type: "drop", target_reps: "8", target_rpe: 9 }],
      }),
    ];
    const result = addSet(list, 0, () => "new-set");
    expect(result[0].sets).toHaveLength(2);
    expect(result[0].sets[1]).toMatchObject({
      id: "new-set",
      set_number: 2,
      type: "drop",
      target_reps: "8",
      target_rpe: 9,
    });
  });
});

describe("removeSet", () => {
  it("elimina la serie y renumera el resto", () => {
    const list = [
      makeExercise({
        sets: [
          { id: "s1", set_number: 1, type: "normal", target_reps: "10", target_rpe: 8 },
          { id: "s2", set_number: 2, type: "normal", target_reps: "10", target_rpe: 8 },
          { id: "s3", set_number: 3, type: "normal", target_reps: "10", target_rpe: 8 },
        ],
      }),
    ];
    const result = removeSet(list, 0, 1);
    expect(result[0].sets.map((s) => s.id)).toEqual(["s1", "s3"]);
    expect(result[0].sets.map((s) => s.set_number)).toEqual([1, 2]);
  });

  it("no elimina la última serie restante de un ejercicio", () => {
    const list = [
      makeExercise({
        sets: [{ id: "s1", set_number: 1, type: "normal", target_reps: "10", target_rpe: 8 }],
      }),
    ];
    const result = removeSet(list, 0, 0);
    expect(result).toBe(list);
    expect(result[0].sets).toHaveLength(1);
  });
});

describe("cycleSetType", () => {
  it("cicla normal -> warmup -> drop -> failure -> normal", () => {
    let list = [makeExercise({ sets: [{ id: "s1", set_number: 1, type: "normal", target_reps: "10" }] })];
    list = cycleSetType(list, 0, 0);
    expect(list[0].sets[0].type).toBe("warmup");
    list = cycleSetType(list, 0, 0);
    expect(list[0].sets[0].type).toBe("drop");
    list = cycleSetType(list, 0, 0);
    expect(list[0].sets[0].type).toBe("failure");
    list = cycleSetType(list, 0, 0);
    expect(list[0].sets[0].type).toBe("normal");
  });
});

describe("updateSetField", () => {
  it("actualiza target_reps como texto libre", () => {
    const list = [makeExercise()];
    const result = updateSetField(list, 0, 0, "target_reps", "5-8");
    expect(result[0].sets[0].target_reps).toBe("5-8");
  });

  it("parsea target_rpe a número", () => {
    const list = [makeExercise()];
    const result = updateSetField(list, 0, 0, "target_rpe", "7.5");
    expect(result[0].sets[0].target_rpe).toBe(7.5);
  });

  it("deja target_rpe indefinido si el valor no es numérico", () => {
    const list = [makeExercise()];
    const result = updateSetField(list, 0, 0, "target_rpe", "");
    expect(result[0].sets[0].target_rpe).toBeUndefined();
  });
});

describe("toggleSuperset", () => {
  it("cicla ninguno -> A -> B -> C -> ninguno", () => {
    let list = [makeExercise({ superset_group: undefined })];
    list = toggleSuperset(list, 0);
    expect(list[0].superset_group).toBe("A");
    list = toggleSuperset(list, 0);
    expect(list[0].superset_group).toBe("B");
    list = toggleSuperset(list, 0);
    expect(list[0].superset_group).toBe("C");
    list = toggleSuperset(list, 0);
    expect(list[0].superset_group).toBeUndefined();
  });
});

describe("updateRestSeconds", () => {
  it("parsea segundos válidos", () => {
    const list = [makeExercise()];
    const result = updateRestSeconds(list, 0, "90");
    expect(result[0].rest_seconds).toBe(90);
  });

  it("deja rest_seconds indefinido con texto vacío", () => {
    const list = [makeExercise({ rest_seconds: 90 })];
    const result = updateRestSeconds(list, 0, "");
    expect(result[0].rest_seconds).toBeUndefined();
  });

  it("deja rest_seconds indefinido con texto no numérico", () => {
    const list = [makeExercise()];
    const result = updateRestSeconds(list, 0, "abc");
    expect(result[0].rest_seconds).toBeUndefined();
  });
});
