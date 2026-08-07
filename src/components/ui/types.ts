import type { SymbolViewProps } from "expo-symbols";

/**
 * Nombre de un SF Symbol. Se deriva de `SymbolViewProps` en vez de escribir
 * `string` para que el autocompletado y el chequeo de nombres inválidos
 * sigan funcionando al pasar el ícono por props.
 */
export type SymbolName = SymbolViewProps["name"];
