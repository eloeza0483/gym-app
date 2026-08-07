import { useCallback, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { localStore } from "@/database/localStore";
import { CURRENT_STUDENT_ID, STUDENTS_ROSTER } from "@/constants/students";
import { getStudentProfile, updateStudentProfile } from "@/utils/studentProfile";
import { User } from "@/interfaces/user";
import { colors } from "@/theme/tokens";

export default function StudentProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);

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
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        <View className="px-6 pt-4 pb-6">
          <Text className="text-3xl font-black text-white">Mi Perfil</Text>
        </View>

        <View className="px-6">
          {/* Foto de perfil */}
          <View className="items-center mb-8">
            <TouchableOpacity
              onPress={handlePickPhoto}
              activeOpacity={0.8}
              className="w-28 h-28 rounded-full bg-ink-900 border border-ink-800 items-center justify-center overflow-hidden"
            >
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={{ width: 112, height: 112 }}
                  contentFit="cover"
                />
              ) : (
                <SymbolView name="person.fill" tintColor={colors.brand} size={40} />
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={handlePickPhoto} activeOpacity={0.7} className="mt-3">
              <Text className="text-brand-400 font-bold text-xs">Cambiar Foto</Text>
            </TouchableOpacity>
          </View>

          {/* Nombre editable */}
          <View className="bg-ink-900 border border-ink-800 rounded-2xl p-4 mb-4">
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
            <TouchableOpacity
              onPress={handleSaveName}
              disabled={!isDirty}
              activeOpacity={0.8}
              className={`mt-3 py-2.5 rounded-xl flex-row justify-center items-center ${
                isDirty ? "bg-brand-500" : "bg-ink-800/60"
              }`}
            >
              <Text
                className={`font-black text-xs uppercase tracking-wider ${
                  isDirty ? "text-ink-950" : "text-neutral-600"
                }`}
              >
                {saved ? "¡Guardado!" : "Guardar"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Email de solo lectura */}
          <View className="bg-ink-900 border border-ink-800 rounded-2xl p-4 mb-8">
            <Text className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest mb-2">
              Correo
            </Text>
            <Text className="text-neutral-400 text-sm font-normal">{email}</Text>
          </View>

          {/* Cerrar sesión */}
          <TouchableOpacity
            onPress={handleLogout}
            activeOpacity={0.8}
            className="bg-ink-900 border border-ink-800 py-3.5 rounded-2xl flex-row justify-center items-center"
          >
            <SymbolView name="rectangle.portrait.and.arrow.right" tintColor={colors.danger} size={16} />
            <Text className="text-red-500 font-black text-xs uppercase tracking-wider ml-2">
              Cerrar Sesión
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}
