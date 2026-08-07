import { Text } from "react-native";

/**
 * El "eyebrow" que titula una sección o una tarjeta.
 *
 * El mismo rol semántico venía pintado en cian en unas pantallas y en gris en
 * otras. La regla que fija este componente: `brand` cuando etiqueta el
 * contenido principal de una tarjeta (es parte del énfasis), `muted` cuando
 * solo separa bloques de una lista.
 */
export type SectionLabelTone = "brand" | "muted" | "subtle";

const TONE: Record<SectionLabelTone, string> = {
  brand: "text-brand-500",
  muted: "text-neutral-400",
  subtle: "text-neutral-500",
};

export interface SectionLabelProps {
  children: string;
  tone?: SectionLabelTone;
  className?: string;
  numberOfLines?: number;
}

export function SectionLabel({
  children,
  tone = "brand",
  className,
  numberOfLines,
}: SectionLabelProps) {
  return (
    <Text
      className={`text-[10px] font-bold uppercase tracking-widest ${TONE[tone]} ${
        className ?? ""
      }`}
      numberOfLines={numberOfLines}
    >
      {children}
    </Text>
  );
}
