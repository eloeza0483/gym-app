import { useCallback, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Text, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { getProfessionalProfile, updateProfessionalProfile } from "@/utils/professionalProfile";
import { colors } from "@/theme/tokens";
import { useAccentTheme } from "@/theme/ThemeContext";
import { THEME_PRESET_LIST, isThemePresetId } from "@/theme/themePresets";
import {
  Button,
  Card,
  PressableScale,
  Screen,
  ScreenHeader,
  ScreenScrollView,
  type SymbolName,
} from "@/components/ui";

const ROLES: { id: number; label: string; icon: SymbolName }[] = [
  { id: 1, label: "Entrenador", icon: "figure.strengthtraining.traditional" },
  { id: 2, label: "Nutriólogo", icon: "fork.knife" },
];

export default function CoachSettingsScreen() {
  const router = useRouter();
  const accent = useAccentTheme();
  const [inviteCode, setInviteCode] = useState("");
  const [roleId, setRoleId] = useState(1);
  const [bio, setBio] = useState("");
  const [savedBio, setSavedBio] = useState("");
  const [saved, setSaved] = useState(false);

  // Recarga al ganar foco (mismo patrón que profile.tsx del alumno).
  useFocusEffect(
    useCallback(() => {
      const profile = getProfessionalProfile();
      setInviteCode(profile.invite_code);
      setRoleId(profile.role_id);
      setBio(profile.bio ?? "");
      setSavedBio(profile.bio ?? "");
      setSaved(false);
    }, [])
  );

  const isDirty = bio.trim() !== savedBio;

  const handleSelectRole = (id: number) => {
    setRoleId(id);
    updateProfessionalProfile({ role_id: id });
  };

  const handleSaveBio = () => {
    Keyboard.dismiss();
    const trimmed = bio.trim();
    updateProfessionalProfile({ bio: trimmed });
    setSavedBio(trimmed);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const handleLogout = () => {
    localStore.delete("user_role");
    router.replace("/");
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
        <ScreenHeader variant="tab" title="Ajustes" subtitle="Tu perfil profesional" className="px-6 pt-4" />

        <ScreenScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 24 }}
        >
          <Card className="mb-4">
            <Text className="text-[10px] font-bold text-brand-500 uppercase tracking-widest mb-3">
              Rol Profesional
            </Text>
            <View className="flex-row gap-3">
              {ROLES.map((role) => {
                const selected = role.id === roleId;
                return (
                  <PressableScale
                    key={role.id}
                    onPress={() => handleSelectRole(role.id)}
                    haptic="light"
                    accessibilityRole="button"
                    className={`flex-1 items-center py-4 rounded-xl border ${
                      selected ? "bg-brand-500/10 border-brand-500/40" : "bg-ink-800/40 border-ink-800"
                    }`}
                  >
                    <SymbolView
                      name={role.icon}
                      tintColor={selected ? accent.brand : colors.iconMuted}
                      size={20}
                    />
                    <Text
                      className={`text-xs font-bold mt-2 ${
                        selected ? "text-brand-500" : "text-neutral-400"
                      }`}
                    >
                      {role.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </Card>

          <Card className="mb-4">
            <Text className="text-[10px] font-bold text-brand-500 uppercase tracking-widest mb-2">
              Bio
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder="Cuéntale a tus alumnos sobre ti (opcional)"
              placeholderTextColor={colors.textPlaceholder}
              multiline
              numberOfLines={3}
              className="text-white text-sm font-normal h-16 leading-relaxed"
            />
            <Button
              label={saved ? "¡Guardado!" : "Guardar"}
              onPress={handleSaveBio}
              disabled={!isDirty}
              size="sm"
              className="mt-3"
            />
          </Card>

          {/* Color de acento — preferencia personal, no es la marca blanca que ve el alumno. */}
          <Card className="mb-4">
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

          <Card className="mb-8">
            <Text className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-2">
              Código de Invitación
            </Text>
            <Text className="text-white text-base font-black">{inviteCode}</Text>
          </Card>

          <Button
            label="Cerrar Sesión"
            icon="rectangle.portrait.and.arrow.right"
            variant="destructive"
            onPress={handleLogout}
          />
        </ScreenScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
