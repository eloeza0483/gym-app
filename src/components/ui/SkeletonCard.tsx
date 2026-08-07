import { Fragment } from "react";
import { Card } from "./Card";
import { Skeleton } from "./Skeleton";

export interface SkeletonCardProps {
  /** Cuántas tarjetas placeholder repetir — una lista corta se ve más real que una sola. */
  count?: number;
  className?: string;
}

/**
 * Tarjeta placeholder compuesta de `Skeleton` — Paso 16.
 *
 * Cubre el único parpadeo real que existe hoy: el frame entre el mount de una
 * pantalla y el `useFocusEffect` que lee MMKV (síncrono, pero no instantáneo
 * en el primer commit). No es una barra de progreso para trabajo real — no
 * hay backend que tarde.
 */
export function SkeletonCard({ count = 1, className }: SkeletonCardProps) {
  return (
    <Fragment>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} padding="md" className={`mb-4 ${className ?? ""}`}>
          <Skeleton width="55%" height={16} className="mb-3" />
          <Skeleton width="90%" height={12} className="mb-2" />
          <Skeleton width="40%" height={12} />
        </Card>
      ))}
    </Fragment>
  );
}
