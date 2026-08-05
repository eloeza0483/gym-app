import React, { useState, useCallback } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { localStore } from "@/database/localStore";
import { STUDENTS_ROSTER } from "@/constants/students";
import { StudentProgram, ProgramDay } from "@/interfaces/workout";

// Resumen del programa activo de un alumno, para pintarlo en su tarjeta.
interface ActiveProgramSummary {
  name: string;
  total_days: number;
  current_position: number;
}

export default function CoachStudentsScreen() {
  const router = useRouter();
  const [programsByStudent, setProgramsByStudent] = useState<
    Record<string, ActiveProgramSummary>
  >({});

  // Recarga al ganar foco: el coach vuelve aquí después de asignar un programa.
  useFocusEffect(
    useCallback(() => {
      const programs =
        localStore.getObject<StudentProgram[]>("student_programs") || [];
      const days = localStore.getObject<ProgramDay[]>("program_days") || [];

      const summaries: Record<string, ActiveProgramSummary> = {};
      programs
        .filter((p) => p.is_active)
        .forEach((p) => {
          summaries[p.student_id] = {
            name: p.name,
            total_days: days.filter((d) => d.program_id === p.id).length,
            current_position: p.current_position,
          };
        });

      setProgramsByStudent(summaries);
    }, [])
  );

  const handleAssign = (studentId: string, studentName: string) => {
    router.push({
      pathname: "/(coach)/programs/assign",
      params: { studentId, studentName },
    });
  };

  return (
    <View className="flex-1 bg-ink-950">
      <SafeAreaView className="flex-1 px-6 pt-4" edges={["top", "left", "right"]}>
        <View className="mb-6">
          <Text className="text-3xl font-black text-white">Mis Alumnos</Text>
          <Text className="text-neutral-400 text-xs mt-1">
            {STUDENTS_ROSTER.length} alumnos vinculados
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {STUDENTS_ROSTER.map((student) => {
            const program = programsByStudent[student.id];

            return (
              <View
                key={student.id}
                className="bg-ink-900 border border-ink-800 rounded-2xl p-5 mb-4"
              >
                <View className="flex-row items-center">
                  <View className="w-11 h-11 rounded-full bg-brand-500/10 border border-brand-500/20 justify-center items-center mr-3">
                    <SymbolView name="person.fill" tintColor="#27C8F5" size={18} />
                  </View>
                  <View className="flex-1 pr-2">
                    <Text className="text-base font-bold text-white">{student.name}</Text>
                    <Text className="text-neutral-500 text-[11px] mt-0.5" numberOfLines={1}>
                      {student.email}
                    </Text>
                  </View>
                </View>

                {/* Estado del programa asignado */}
                <View className="border-t border-ink-800/60 mt-4 pt-3">
                  {program ? (
                    <>
                      <View className="flex-row items-center justify-between">
                        <Text className="text-white font-bold text-xs flex-1 pr-2" numberOfLines={1}>
                          {program.name}
                        </Text>
                        <View className="bg-brand-500/10 border border-brand-500/20 px-2.5 py-1 rounded-full">
                          <Text className="text-[10px] font-semibold text-brand-500 uppercase">
                            Día {program.current_position} de {program.total_days}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleAssign(student.id, student.name)}
                        activeOpacity={0.7}
                        className="mt-3 bg-ink-800/80 py-2 rounded-xl flex-row justify-center items-center border border-ink-700/50"
                      >
                        <SymbolView name="arrow.triangle.2.circlepath" tintColor="#a3a3a3" size={13} />
                        <Text className="text-neutral-300 font-bold text-xs ml-2">
                          Cambiar Programa
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <Text className="text-neutral-500 text-xs">
                        Sin programa asignado
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleAssign(student.id, student.name)}
                        activeOpacity={0.8}
                        className="mt-3 bg-brand-500 py-2.5 rounded-xl flex-row justify-center items-center"
                      >
                        <SymbolView name="plus" tintColor="#000000" size={13} />
                        <Text className="text-ink-950 font-black text-xs ml-2 uppercase tracking-wider">
                          Asignar Programa
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
