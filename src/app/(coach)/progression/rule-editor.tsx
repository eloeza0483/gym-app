import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  PROGRESSION_CADENCE_LABELS,
  ProgressionAmountMode,
  ProgressionCadence,
  ProgressionRule,
} from "@/interfaces/workout";
import { colors } from "@/theme/tokens";
import {
  computeCap,
  deleteRule,
  getRule,
  suggestAnchorWeight,
  upsertRule,
} from "@/utils/progression";
import { Button, Card, Chip, Screen, ScreenHeader, ScreenScrollView, SectionLabel } from "@/components/ui";

const CADENCES: ProgressionCadence[] = ["weekly", "biweekly", "monthly"];

// A diferencia de los dos sheets del Paso 16, este NO usa un borrador en MMKV:
// una regla es una entidad independiente que se escribe entera al guardar, no
// una porción del estado de la pantalla padre. El padre la relee en su
// `useFocusEffect`, que cubre igual el cierre por gesto nativo.
export default function ProgressionRuleEditorSheet() {
  const router = useRouter();
  const { studentId, templateId, exerciseId, exerciseName } = useLocalSearchParams<{
    studentId: string;
    templateId: string;
    exerciseId: string;
    exerciseName: string;
  }>();

  const [existing] = useState<ProgressionRule | undefined>(() =>
    getRule(studentId, templateId, exerciseId)
  );
  // PR de peso máximo del alumno en este ejercicio. null si nunca lo entrenó:
  // ahí el coach escribe el ancla a mano.
  const [suggestedAnchor] = useState<number | null>(() =>
    suggestAnchorWeight(studentId, exerciseId)
  );

  const [incrementMode, setIncrementMode] = useState<ProgressionAmountMode>(
    existing?.increment_mode ?? "absolute"
  );
  const [incrementValue, setIncrementValue] = useState(
    existing ? String(existing.increment_value) : "2.5"
  );
  const [cadence, setCadence] = useState<ProgressionCadence>(existing?.cadence ?? "weekly");
  const [limitMode, setLimitMode] = useState<ProgressionAmountMode>(
    existing?.limit_mode ?? "absolute"
  );
  const [limitValue, setLimitValue] = useState(existing ? String(existing.limit_value) : "10");
  const [anchorWeight, setAnchorWeight] = useState(
    existing ? String(existing.anchor_weight) : suggestedAnchor !== null ? String(suggestedAnchor) : ""
  );

  const parsedIncrement = Number(incrementValue.replace(",", "."));
  const parsedLimit = Number(limitValue.replace(",", "."));
  const parsedAnchor = Number(anchorWeight.replace(",", "."));

  const isValid =
    parsedIncrement > 0 && parsedLimit > 0 && parsedAnchor > 0;

  // Vista previa en vivo del techo: es el número que el coach está acordando.
  const previewCap = isValid
    ? computeCap({
        anchor_weight: parsedAnchor,
        limit_mode: limitMode,
        limit_value: parsedLimit,
      } as ProgressionRule)
    : null;

  const handleSave = () => {
    if (!isValid) return;
    const now = new Date().toISOString();

    upsertRule({
      id: existing?.id ?? `progrule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      student_id: studentId,
      template_id: templateId,
      exercise_id: exerciseId,
      increment_mode: incrementMode,
      increment_value: parsedIncrement,
      cadence,
      limit_mode: limitMode,
      limit_value: parsedLimit,
      anchor_weight: parsedAnchor,
      // Editar una regla existente NO reinicia su reloj: el alumno no pierde
      // el avance de la semana en curso porque el coach corrigió un número.
      last_increment_at: existing?.last_increment_at ?? now,
      created_at: existing?.created_at ?? now,
    });

    router.back();
  };

  const handleDelete = () => {
    if (!existing) return;
    Alert.alert(
      "Quitar progresión",
      `${exerciseName} dejará de subir de peso automáticamente.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Quitar",
          style: "destructive",
          onPress: () => {
            deleteRule(existing.id);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <Screen>
      <ScreenHeader
        variant="stacked"
        title={exerciseName}
        left={{ label: "Cancelar", onPress: () => router.back() }}
        right={{ label: "Guardar", onPress: handleSave, disabled: !isValid }}
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScreenScrollView
          withinTabs={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20 }}
        >
          <SectionLabel tone="brand">Cuánto sube</SectionLabel>
          <View className="flex-row gap-2 mt-3 mb-3">
            <Chip
              label="Kilos"
              selected={incrementMode === "absolute"}
              onPress={() => setIncrementMode("absolute")}
            />
            <Chip
              label="Porcentaje"
              selected={incrementMode === "percent"}
              onPress={() => setIncrementMode("percent")}
            />
          </View>
          <Card padding="md" className="flex-row items-center mb-6">
            <TextInput
              value={incrementValue}
              onChangeText={setIncrementValue}
              keyboardType="decimal-pad"
              placeholder="2.5"
              placeholderTextColor={colors.textPlaceholder}
              className="flex-1 text-white text-2xl font-black"
            />
            <Text className="text-neutral-500 text-sm font-bold ml-2">
              {incrementMode === "absolute" ? "kg" : "%"}
            </Text>
          </Card>

          <SectionLabel tone="brand">Cada cuánto</SectionLabel>
          <View className="flex-row gap-2 mt-3 mb-6">
            {CADENCES.map((option) => (
              <Chip
                key={option}
                label={PROGRESSION_CADENCE_LABELS[option]}
                selected={cadence === option}
                onPress={() => setCadence(option)}
              />
            ))}
          </View>

          <SectionLabel tone="brand">Peso de referencia</SectionLabel>
          <Card padding="md" className="flex-row items-center mt-3 mb-2">
            <TextInput
              value={anchorWeight}
              onChangeText={setAnchorWeight}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.textPlaceholder}
              className="flex-1 text-white text-2xl font-black"
            />
            <Text className="text-neutral-500 text-sm font-bold ml-2">kg</Text>
          </Card>
          <Text className="text-neutral-500 text-[11px] font-normal mb-6">
            {suggestedAnchor !== null
              ? `Su récord actual es ${suggestedAnchor} kg. El tope se calcula sobre este número y no se mueve después.`
              : "El alumno todavía no tiene récord en este ejercicio. Escribe el peso de referencia sobre el que quieres calcular el tope."}
          </Text>

          <SectionLabel tone="brand">Hasta dónde</SectionLabel>
          <View className="flex-row gap-2 mt-3 mb-3">
            <Chip
              label="Kilos"
              selected={limitMode === "absolute"}
              onPress={() => setLimitMode("absolute")}
            />
            <Chip
              label="Porcentaje"
              selected={limitMode === "percent"}
              onPress={() => setLimitMode("percent")}
            />
          </View>
          <Card padding="md" className="flex-row items-center mb-3">
            <TextInput
              value={limitValue}
              onChangeText={setLimitValue}
              keyboardType="decimal-pad"
              placeholder="10"
              placeholderTextColor={colors.textPlaceholder}
              className="flex-1 text-white text-2xl font-black"
            />
            <Text className="text-neutral-500 text-sm font-bold ml-2">
              {limitMode === "absolute" ? "kg más" : "% más"}
            </Text>
          </Card>

          {previewCap !== null ? (
            <View className="bg-brand-500/10 border border-brand-500/20 rounded-2xl px-4 py-3 mb-6">
              <Text className="text-neutral-400 text-[10px] uppercase font-semibold tracking-wider">
                Tope
              </Text>
              <Text className="text-white text-xl font-black mt-0.5">{previewCap} kg</Text>
              <Text className="text-neutral-400 text-[11px] font-normal mt-1">
                Al llegar aquí la progresión se detiene sola y te avisamos en el Panel.
              </Text>
            </View>
          ) : null}

          {existing ? (
            <Button
              label="Quitar progresión"
              icon="trash"
              variant="destructive"
              onPress={handleDelete}
              className="mb-6"
            />
          ) : null}
        </ScreenScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
