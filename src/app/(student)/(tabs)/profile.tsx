import { useCallback, useRef, useState } from "react";
import { Keyboard, Text, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { localStore } from "@/database/localStore";
import { CURRENT_STUDENT_ID, STUDENTS_ROSTER } from "@/constants/students";
import { getStudentProfile, updateStudentProfile } from "@/utils/studentProfile";
import { User } from "@/interfaces/user";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import { THEME_PRESET_LIST, isThemePresetId } from "@/theme/themePresets";
import { Button, Card, PressableScale, Screen, ScreenScrollView } from "@/components/ui";
// SPIKE — import temporal, se borra en el commit siguiente.
import SpikeActivity from "@/widgets/SpikeActivity";
import type { LiveActivity } from "expo-widgets";

export default function StudentProfileScreen() {
  const router = useRouter();
  const accent = useAccentTheme();
  const [profile, setProfile] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  // SPIKE — ref temporal, se borra en el commit siguiente.
  const spikeActivityRef = useRef<LiveActivity<{ startedAt: number }> | null>(null);

  // Recarga al ganar foco (mismo patrón que home.tsx): si el alumno editó y
  // volvió a esta pantalla, o si el nombre cambió en otro lugar.
  useFocusEffect(
    useCallback(() => {
      const current = getStudentProfile(CURRENT_STUDENT_ID);
      if (current) {
        setProfile(current);
        setName(current.name);
      }
      setSaved(false);
    }, [])
  );

  const email =
    STUDENTS_ROSTER.find((s) => s.id === CURRENT_STUDENT_ID)?.email ?? "";

  const isDirty = profile !== null && name.trim() !== profile.name && name.trim().length > 0;

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      alert("Necesitamos acceso a tus fotos para poder cambiar tu foto de perfil.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (result.canceled) return;

    const uri = result.assets[0].uri;
    const updated = updateStudentProfile(CURRENT_STUDENT_ID, { avatar_url: uri });
    if (updated) setProfile(updated);
  };

  const handleSaveName = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    Keyboard.dismiss();
    const updated = updateStudentProfile(CURRENT_STUDENT_ID, { name: trimmed });
    if (updated) {
      setProfile(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    }
  };

  const handleLogout = () => {
    localStore.delete("user_role");
    router.replace("/");
  };

  return (
    <Screen>
      <ScreenScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16 }}>
        <Text className="text-3xl font-black text-white mb-8">Mi Perfil</Text>

        {/* Foto de perfil */}
        <View className="items-center mb-8">
          <PressableScale
            onPress={handlePickPhoto}
            haptic="light"
            accessibilityRole="button"
            className="w-28 h-28 rounded-full bg-ink-900 border border-ink-800 items-center justify-center overflow-hidden"
          >
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={{ width: 112, height: 112 }}
                contentFit="cover"
              />
            ) : (
              <SymbolView name="person.fill" tintColor={accent.brand} size={40} />
            )}
          </PressableScale>
          <PressableScale onPress={handlePickPhoto} haptic="light" className="mt-3">
            <Text className="text-brand-400 font-bold text-xs">Cambiar Foto</Text>
          </PressableScale>
        </View>

        {/* Nombre editable */}
        <Card className="mb-4">
          <Text className="text-[10px] font-bold text-brand-500 uppercase tracking-widest mb-2">
            Nombre
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Tu nombre"
            placeholderTextColor={colors.textPlaceholder}
            className="text-white text-base font-bold pb-2 border-b border-ink-800"
          />
          <Button
            label={saved ? "¡Guardado!" : "Guardar"}
            onPress={handleSaveName}
            disabled={!isDirty}
            size="sm"
            className="mt-3"
          />
        </Card>

        {/* Email de solo lectura */}
        <Card className="mb-8">
          <Text className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-2">
            Correo
          </Text>
          <Text className="text-neutral-400 text-sm font-normal">{email}</Text>
        </Card>

        {/* Color de acento — preferencia personal, no afecta al coach ni a otros alumnos. */}
        <Card className="mb-8">
          <Text className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-3">
            Color de la App
          </Text>
          <View className="flex-row flex-wrap gap-3">
            {THEME_PRESET_LIST.map((preset) => {
              const selected = preset.id === accent.presetId;
              return (
                // El anillo de selección va en una vista aparte, superpuesta: si
                // el `borderWidth` viviera en la misma vista que el ícono, RN
                // reduce su caja de contenido y el check queda descentrado.
                <View key={preset.id} className="w-11 h-11">
                  <View
                    className="w-11 h-11 rounded-full overflow-hidden"
                    style={{ backgroundColor: preset.scale[500] }}
                  >
                    <PressableScale
                      onPress={() => {
                        if (isThemePresetId(preset.id)) accent.setPresetId(preset.id);
                      }}
                      haptic="light"
                      accessibilityRole="button"
                      accessibilityLabel={preset.label}
                      className="w-11 h-11 items-center justify-center"
                    >
                      {selected ? (
                        <SymbolView name="checkmark" tintColor={preset.onBrand} size={16} />
                      ) : null}
                    </PressableScale>
                  </View>
                  {selected ? (
                    <View
                      pointerEvents="none"
                      className="rounded-full"
                      style={{
                        position: "absolute",
                        top: -3,
                        left: -3,
                        right: -3,
                        bottom: -3,
                        borderWidth: 3,
                        borderColor: colors.textPrimary,
                      }}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        </Card>

        {/* SPIKE — botones temporales, se borran en el commit siguiente. */}
        <Card padding="sm" radius="xl">
          <Text className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-2">
            Spike Live Activity
          </Text>
          <View className="flex-row gap-2">
            <Button
              label="Iniciar"
              variant="primary"
              size="md"
              onPress={() => {
                try {
                  spikeActivityRef.current = SpikeActivity.start(
                    { startedAt: Date.now() },
                    "gymapp:///workout/active?sessionId=spike"
                  );
                } catch (e) {
                  console.warn("[spike] start falló:", e);
                }
              }}
            />
            <Button
              label="Terminar"
              variant="secondary"
              size="md"
              onPress={() => {
                try {
                  const live = spikeActivityRef.current ?? SpikeActivity.getInstances()[0];
                  live?.end("immediate");
                  spikeActivityRef.current = null;
                } catch (e) {
                  console.warn("[spike] end falló:", e);
                }
              }}
            />
          </View>
        </Card>

        {/* Cerrar sesión */}
        <PressableScale
          onPress={handleLogout}
          haptic="light"
          accessibilityRole="button"
          className="bg-ink-900 border border-ink-800 py-3.5 rounded-2xl flex-row justify-center items-center"
        >
          <SymbolView name="rectangle.portrait.and.arrow.right" tintColor={colors.danger} size={16} />
          <Text className="text-red-500 font-black text-xs uppercase tracking-wider ml-2">
            Cerrar Sesión
          </Text>
        </PressableScale>
      </ScreenScrollView>
    </Screen>
  );
}
