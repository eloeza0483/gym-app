import { localStore } from "@/database/localStore";
import { EXERCISES_CATALOG } from "@/constants/exercises";
import { STUDENTS_ROSTER } from "@/constants/students";
import { StudentRelation } from "@/interfaces/user";
import {
  ProgressionCadence,
  ProgressionRule,
  SessionSet,
} from "@/interfaces/workout";
import { getExerciseSessionEntries, getPersonalRecords } from "./progressAggregation";

// Salto mínimo real de una barra olímpica (disco de 1.25 kg por lado). Todo
// objetivo se redondea a un múltiplo de esto: un 10% sobre 62.5 da 68.75, un
// número que no existe en ningún gimnasio.
export const PLATE_STEP_KG = 2.5;

// Ventanas rolling en días, NO mes/semana calendario — mismo criterio que
// coachDashboard.ts, para no tener el corte artificial de "entrenó domingo,
// hoy es lunes, ya cuenta como otra semana".
export const CADENCE_DAYS: Record<ProgressionCadence, number> = {
  weekly: 7,
  biweekly: 14,
  monthly: 30,
};

export interface ProgressionRuleStatus {
  rule: ProgressionRule;
  exerciseName: string;
  // Peso base: lo más pesado que levantó el alumno la última vez que hizo este
  // ejercicio. null si nunca lo entrenó — la regla existe pero todavía no
  // tiene de dónde partir.
  previousWeight: number | null;
  cap: number;
  // Objetivo de la serie más pesada. null cuando previousWeight es null.
  currentTarget: number | null;
  isCapped: boolean;
  // true si HOY ya toca subir según la cadencia (el calendario autoriza; la
  // sesión completada es la que finalmente lo consume).
  isDueForIncrement: boolean;
}

export interface CappedProgression {
  ruleId: string;
  studentId: string;
  studentName: string;
  exerciseName: string;
  cap: number;
}

function daysBetween(fromISO: string, to: Date): number {
  const ms = to.getTime() - new Date(fromISO).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

export function loadProgressionRules(): ProgressionRule[] {
  return localStore.getObject<ProgressionRule[]>("progression_rules") || [];
}

export function saveProgressionRules(rules: ProgressionRule[]): void {
  localStore.set("progression_rules", rules);
}

// Techo absoluto de la regla, anclado a `anchor_weight` (capturado al crearla).
// A diferencia del incremento, NO se mueve con lo que haga el alumno: es el
// número fijo que el coach acordó desde el día 1.
export function computeCap(rule: ProgressionRule): number {
  const raw =
    rule.limit_mode === "absolute"
      ? rule.anchor_weight + rule.limit_value
      : rule.anchor_weight * (1 + rule.limit_value / 100);
  return roundToPlate(raw);
}

export function roundToPlate(kg: number): number {
  return Math.round(kg / PLATE_STEP_KG) * PLATE_STEP_KG;
}

// ¿El calendario ya autoriza el siguiente escalón? La sesión completada es la
// que realmente lo consume (ver bumpProgressionAfterSession), así que dos
// sesiones en la misma semana no suben dos veces.
export function isDueForIncrement(rule: ProgressionRule, now: Date = new Date()): boolean {
  return daysBetween(rule.last_increment_at, now) >= CADENCE_DAYS[rule.cadence];
}

// Objetivo para UNA serie, a partir del peso que el alumno usó en esa misma
// serie la vez pasada. Si no toca subir, el objetivo es repetir ese peso —
// mantener también es una instrucción, no una ausencia de instrucción.
export function computeTargetForSet(
  rule: ProgressionRule,
  previousWeight: number,
  now: Date = new Date()
): number {
  const increment = isDueForIncrement(rule, now)
    ? rule.increment_mode === "absolute"
      ? rule.increment_value
      : previousWeight * (rule.increment_value / 100)
    : 0;

  const target = roundToPlate(previousWeight + increment);
  // El tope se compara contra la serie más pesada, pero se aplica a cada una:
  // ninguna serie debe pedir más que el techo acordado.
  return Math.min(target, computeCap(rule));
}

function resolveExerciseName(exerciseId: string): string {
  return EXERCISES_CATALOG.find((e) => e.id === exerciseId)?.name ?? exerciseId;
}

// Auto-progresión solo aplica a ejercicios de peso × reps: "subir 2.5 kg" no
// significa nada en duración o distancia. El catálogo no define tracking_type
// en la mayoría de sus entradas, y el default efectivo es "weight_reps".
export function supportsProgression(exerciseId: string): boolean {
  const exercise = EXERCISES_CATALOG.find((e) => e.id === exerciseId);
  return (exercise?.tracking_type ?? "weight_reps") === "weight_reps";
}

// Pesos de la última sesión completada con ese ejercicio, indexados por
// set_number. Reutiliza getExerciseSessionEntries (progressAggregation), que
// devuelve las sesiones en orden ascendente ya filtradas a series calificantes
// (sin calentamiento, solo completadas) — la última entrada es "la vez pasada".
//
// Se importa de ahí y no de workoutSession.ts a propósito: workoutSession.ts
// importa ESTE módulo para aplicar los objetivos, y el import cruzado cerraría
// un ciclo.
function previousSetsByNumber(
  studentId: string,
  exerciseId: string
): Map<number, number> {
  const entries = getExerciseSessionEntries(studentId, exerciseId);
  const byNumber = new Map<number, number>();

  const lastSession = entries[entries.length - 1];
  if (!lastSession) return byNumber;

  for (const set of lastSession.sets) {
    if (set.actual_weight == null) continue;
    byNumber.set(set.set_number, set.actual_weight);
  }
  return byNumber;
}

export function getRuleStatus(
  rule: ProgressionRule,
  now: Date = new Date()
): ProgressionRuleStatus {
  const byNumber = previousSetsByNumber(rule.student_id, rule.exercise_id);
  const weights = [...byNumber.values()];
  const previousWeight = weights.length > 0 ? Math.max(...weights) : null;
  const cap = computeCap(rule);
  const currentTarget =
    previousWeight !== null ? computeTargetForSet(rule, previousWeight, now) : null;

  return {
    rule,
    exerciseName: resolveExerciseName(rule.exercise_id),
    previousWeight,
    cap,
    currentTarget,
    isCapped: currentTarget !== null && currentTarget >= cap,
    isDueForIncrement: isDueForIncrement(rule, now),
  };
}

export function getRulesForStudent(studentId: string): ProgressionRule[] {
  return loadProgressionRules().filter((r) => r.student_id === studentId);
}

export function getRule(
  studentId: string,
  templateId: string,
  exerciseId: string
): ProgressionRule | undefined {
  return loadProgressionRules().find(
    (r) =>
      r.student_id === studentId &&
      r.template_id === templateId &&
      r.exercise_id === exerciseId
  );
}

// Crea o reemplaza la regla de (alumno, rutina, ejercicio). Una sola regla por
// combinación: guardar dos veces edita, no duplica.
export function upsertRule(rule: ProgressionRule): void {
  const rules = loadProgressionRules();
  const existing = rules.findIndex(
    (r) =>
      r.student_id === rule.student_id &&
      r.template_id === rule.template_id &&
      r.exercise_id === rule.exercise_id
  );

  if (existing >= 0) {
    const next = [...rules];
    next[existing] = rule;
    saveProgressionRules(next);
    return;
  }
  saveProgressionRules([...rules, rule]);
}

export function deleteRule(ruleId: string): void {
  saveProgressionRules(loadProgressionRules().filter((r) => r.id !== ruleId));
}

// Prellena `anchor_weight` del editor con el PR de peso máximo del alumno en
// ese ejercicio. null si nunca lo entrenó: ahí el coach lo escribe a mano.
export function suggestAnchorWeight(
  studentId: string,
  exerciseId: string
): number | null {
  const record = getPersonalRecords(studentId).find(
    (pr) => pr.exerciseId === exerciseId && pr.prType === "max_weight"
  );
  return record?.value ?? null;
}

function hasAutoProgressionEnabled(studentId: string): boolean {
  const relations = localStore.getObject<StudentRelation[]>("student_relations") || [];
  return relations.find((r) => r.student_id === studentId)?.auto_progression === true;
}

// Escribe `planned_weight` en las series de una sesión recién generada, según
// las reglas de (alumno, rutina). Devuelve el arreglo intacto si el alumno no
// tiene el master switch activo: una regla guardada queda inerte hasta que el
// coach enciende el switch de la tarjeta del alumno.
//
// El objetivo se calcula por SERIE, emparejando por `set_number` contra la
// sesión anterior, para preservar la forma que diseñó el coach: una sesión de
// 60/65/55 progresa a 62.5/67.5/57.5, no a tres series planas del mismo peso.
export function applyProgressionTargets(
  studentId: string,
  templateId: string,
  sets: SessionSet[],
  exerciseIdBySessionExerciseId: Map<string, string>,
  now: Date = new Date()
): SessionSet[] {
  if (!hasAutoProgressionEnabled(studentId)) return sets;

  const rulesByExerciseId = new Map(
    loadProgressionRules()
      .filter(
        (r) =>
          r.student_id === studentId &&
          r.template_id === templateId &&
          supportsProgression(r.exercise_id)
      )
      .map((r) => [r.exercise_id, r])
  );
  if (rulesByExerciseId.size === 0) return sets;

  // Una lectura de historial por ejercicio, no una por serie.
  const previousByExerciseId = new Map<string, Map<number, number>>();
  for (const exerciseId of rulesByExerciseId.keys()) {
    previousByExerciseId.set(exerciseId, previousSetsByNumber(studentId, exerciseId));
  }

  return sets.map((set) => {
    // El calentamiento se hace con peso libre a criterio del alumno; el
    // objetivo es para las series de trabajo.
    if (set.set_type === "warmup") return set;

    const exerciseId = exerciseIdBySessionExerciseId.get(set.session_exercise_id);
    if (!exerciseId) return set;

    const rule = rulesByExerciseId.get(exerciseId);
    const byNumber = previousByExerciseId.get(exerciseId);
    if (!rule || !byNumber || byNumber.size === 0) return set; // Sin historial no hay de dónde partir.

    // Fallback para una serie que la sesión pasada no tuvo (el coach agregó
    // una cuarta): parte del peso más pesado que ya registró.
    const previous = byNumber.get(set.set_number) ?? Math.max(...byNumber.values());

    return { ...set, planned_weight: computeTargetForSet(rule, previous, now) };
  });
}

// Consume el escalón de calendario de las reglas cuyo ejercicio apareció en la
// sesión recién terminada.
//
// Se evalúa contra `startedAt` (no contra "ahora") porque ese es el instante en
// que se calcularon los objetivos que el alumno acaba de entrenar — si no
// tocaba subir cuando empezó, terminar no debe consumir el escalón.
//
// Va en el FINISH y no en el CREATE a propósito: así descartar un
// entrenamiento a medias no quema la subida de la semana y
// discardWorkoutSession no necesita ninguna lógica de rollback.
export function bumpProgressionAfterSession(
  studentId: string,
  exerciseIds: string[],
  startedAt: string,
  completedAt: string
): void {
  const rules = loadProgressionRules();
  const trained = new Set(exerciseIds);
  const startDate = new Date(startedAt);
  let changed = false;

  const next = rules.map((rule) => {
    if (rule.student_id !== studentId || !trained.has(rule.exercise_id)) return rule;
    if (!isDueForIncrement(rule, startDate)) return rule;
    changed = true;
    return { ...rule, last_increment_at: completedAt };
  });

  if (changed) saveProgressionRules(next);
}

// Reglas que ya tocaron su techo: el alumno llegó al peso que el coach fijó
// como límite y la progresión automática no puede seguir sola. Alimenta la
// sección de alerta del panel del coach.
export function getCappedProgressions(now: Date = new Date()): CappedProgression[] {
  const capped: CappedProgression[] = [];

  for (const rule of loadProgressionRules()) {
    if (!hasAutoProgressionEnabled(rule.student_id)) continue;

    const status = getRuleStatus(rule, now);
    if (!status.isCapped) continue;

    capped.push({
      ruleId: rule.id,
      studentId: rule.student_id,
      studentName:
        STUDENTS_ROSTER.find((s) => s.id === rule.student_id)?.name ?? rule.student_id,
      exerciseName: status.exerciseName,
      cap: status.cap,
    });
  }

  return capped;
}
