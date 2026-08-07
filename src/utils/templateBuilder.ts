import { Exercise, SetType, TemplateExercise, TemplateSet } from "@/interfaces/workout";

// Lógica pura de edición del creador de plantillas (`(coach)/templates/create.tsx`).
// Cada función toma el arreglo actual de `TemplateExercise[]` y devuelve el
// siguiente arreglo — sin efectos secundarios, sin `setState`, para poder
// probarla sin renderizar el componente.

export function addExerciseFromCatalog(
  exercises: TemplateExercise[],
  exercise: Exercise,
  idFactory: () => string = () => `ex-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`
): TemplateExercise[] {
  const newTemplateExercise: TemplateExercise = {
    id: idFactory(),
    exercise_id: exercise.id,
    name: exercise.name,
    order_position: exercises.length + 1,
    sets: [1, 2, 3].map((n) => ({
      id: `set-${n}-${Date.now()}`,
      set_number: n,
      type: "normal",
      target_reps: "10-12",
      target_rpe: 8,
    })),
  };

  return [...exercises, newTemplateExercise];
}

export function removeExercise(exercises: TemplateExercise[], index: number): TemplateExercise[] {
  return exercises
    .filter((_, i) => i !== index)
    .map((item, i) => ({ ...item, order_position: i + 1 }));
}

export function moveExercise(
  exercises: TemplateExercise[],
  index: number,
  direction: "up" | "down"
): TemplateExercise[] {
  if (
    (direction === "up" && index === 0) ||
    (direction === "down" && index === exercises.length - 1)
  ) {
    return exercises;
  }

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  const updated = [...exercises];
  [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];

  return updated.map((item, i) => ({ ...item, order_position: i + 1 }));
}

export function addSet(
  exercises: TemplateExercise[],
  exerciseIndex: number,
  idFactory: () => string = () => `set-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`
): TemplateExercise[] {
  const updated = [...exercises];
  const targetEx = { ...updated[exerciseIndex] };
  const currentSets = targetEx.sets;
  const lastSet = currentSets[currentSets.length - 1];

  const newSet: TemplateSet = {
    id: idFactory(),
    set_number: currentSets.length + 1,
    type: lastSet ? lastSet.type : "normal",
    target_reps: lastSet ? lastSet.target_reps : "10-12",
    target_rpe: lastSet ? lastSet.target_rpe : 8,
  };

  targetEx.sets = [...currentSets, newSet];
  updated[exerciseIndex] = targetEx;
  return updated;
}

export function removeSet(
  exercises: TemplateExercise[],
  exerciseIndex: number,
  setIndex: number
): TemplateExercise[] {
  const updated = [...exercises];
  const targetEx = { ...updated[exerciseIndex] };
  if (targetEx.sets.length <= 1) return exercises; // Mantener al menos 1 serie

  const filteredSets = targetEx.sets.filter((_, i) => i !== setIndex);
  targetEx.sets = filteredSets.map((s, i) => ({ ...s, set_number: i + 1 }));
  updated[exerciseIndex] = targetEx;
  return updated;
}

export function cycleSetType(
  exercises: TemplateExercise[],
  exerciseIndex: number,
  setIndex: number
): TemplateExercise[] {
  const types: SetType[] = ["normal", "warmup", "drop", "failure"];
  const updated = [...exercises];
  const targetEx = { ...updated[exerciseIndex] };
  const sets = [...targetEx.sets];
  const currentType = sets[setIndex].type;
  const nextIndex = (types.indexOf(currentType) + 1) % types.length;

  sets[setIndex] = { ...sets[setIndex], type: types[nextIndex] };
  targetEx.sets = sets;
  updated[exerciseIndex] = targetEx;
  return updated;
}

export function updateSetField(
  exercises: TemplateExercise[],
  exerciseIndex: number,
  setIndex: number,
  field: "target_reps" | "target_rpe",
  value: string
): TemplateExercise[] {
  const updated = [...exercises];
  const targetEx = { ...updated[exerciseIndex] };
  const sets = [...targetEx.sets];

  if (field === "target_reps") {
    sets[setIndex] = { ...sets[setIndex], target_reps: value };
  } else {
    const parsed = parseFloat(value);
    sets[setIndex] = {
      ...sets[setIndex],
      target_rpe: isNaN(parsed) ? undefined : parsed,
    };
  }

  targetEx.sets = sets;
  updated[exerciseIndex] = targetEx;
  return updated;
}

export function toggleSuperset(
  exercises: TemplateExercise[],
  exerciseIndex: number
): TemplateExercise[] {
  const groups: (string | undefined)[] = [undefined, "A", "B", "C"];
  const updated = [...exercises];
  const currentGroup = updated[exerciseIndex].superset_group;
  const nextIndex = (groups.indexOf(currentGroup) + 1) % groups.length;

  updated[exerciseIndex] = {
    ...updated[exerciseIndex],
    superset_group: groups[nextIndex],
  };
  return updated;
}

export function updateRestSeconds(
  exercises: TemplateExercise[],
  exerciseIndex: number,
  value: string
): TemplateExercise[] {
  const parsed = parseInt(value, 10);
  const updated = [...exercises];
  updated[exerciseIndex] = {
    ...updated[exerciseIndex],
    rest_seconds: value.trim() === "" || isNaN(parsed) ? undefined : parsed,
  };
  return updated;
}
