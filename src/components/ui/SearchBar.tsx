import { TextInput, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { colors } from "@/theme/tokens";
import { PressableScale } from "./PressableScale";

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Márgenes externos. */
  className?: string;
  autoFocus?: boolean;
}

/**
 * Campo de búsqueda. Reemplaza las 3 copias del mismo bloque (biblioteca del
 * alumno, catálogo del coach y buscador del creador de plantillas).
 *
 * Agrega lo que ninguna de las tres tenía: botón para limpiar el texto.
 */
export function SearchBar({
  value,
  onChangeText,
  placeholder = "Buscar...",
  className,
  autoFocus,
}: SearchBarProps) {
  return (
    <View
      className={`flex-row items-center bg-ink-900 border border-ink-800 rounded-xl px-3 py-2 gap-2 ${
        className ?? ""
      }`}
    >
      <SymbolView name="magnifyingglass" tintColor={colors.iconMuted} size={18} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textPlaceholder}
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        returnKeyType="search"
        className="flex-1 text-white text-sm font-medium"
      />
      {value.length > 0 ? (
        <PressableScale
          onPress={() => onChangeText("")}
          accessibilityRole="button"
          accessibilityLabel="Limpiar búsqueda"
          // Área táctil mayor que el ícono: 18 px es imposible de acertar.
          hitSlop={10}
        >
          <SymbolView
            name="xmark.circle.fill"
            tintColor={colors.iconSubtle}
            size={16}
          />
        </PressableScale>
      ) : null}
    </View>
  );
}
