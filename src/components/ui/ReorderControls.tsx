import { View } from "react-native";
import { SymbolView } from "expo-symbols";
import { colors } from "@/theme/tokens";
import { PressableScale } from "./PressableScale";

/**
 * Bloque chevron-arriba / chevron-abajo / basura para reordenar y quitar un
 * ítem de una lista editable. Estaba duplicado palabra por palabra entre
 * `programs/assign.tsx` (cola de rutinas) y `templates/create.tsx` (lista de
 * ejercicios).
 */
export interface ReorderControlsProps {
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  className?: string;
}

export function ReorderControls({
  onMoveUp,
  onMoveDown,
  onRemove,
  canMoveUp,
  canMoveDown,
  className,
}: ReorderControlsProps) {
  return (
    <View className={`flex-row items-center ${className ?? ""}`}>
      <PressableScale
        onPress={onMoveUp}
        disabled={!canMoveUp}
        accessibilityRole="button"
        className="p-1 opacity-80"
      >
        <SymbolView name="chevron.up" tintColor={canMoveUp ? colors.icon : colors.iconDisabled} size={18} />
      </PressableScale>
      <PressableScale
        onPress={onMoveDown}
        disabled={!canMoveDown}
        accessibilityRole="button"
        className="p-1 opacity-80"
      >
        <SymbolView
          name="chevron.down"
          tintColor={canMoveDown ? colors.icon : colors.iconDisabled}
          size={18}
        />
      </PressableScale>
      <PressableScale onPress={onRemove} haptic="light" accessibilityRole="button" className="p-1 ml-1">
        <SymbolView name="trash.fill" tintColor={colors.danger} size={18} />
      </PressableScale>
    </View>
  );
}
