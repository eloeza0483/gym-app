import { useEffect, useRef } from "react";
import type { LiveActivity } from "expo-widgets";
import WorkoutActivity from "@/widgets/WorkoutActivity";
import { WorkoutActivityProps, buildActivityDeepLink, shouldUpdateActivity } from "@/utils/liveActivity";

// Todo envuelto en try/catch a propósito: ActivityKit puede fallar por
// razones fuera de nuestro control (Live Activities desactivadas por el
// usuario, simulador sin el entitlement, Android donde expo-widgets no tiene
// módulo nativo) — nada de eso debe tronar Workout Mode, que funciona igual
// sin la Live Activity.
export function useWorkoutLiveActivity(params: {
  enabled: boolean;
  sessionId: string | undefined;
  props: WorkoutActivityProps | null;
}) {
  const { enabled, sessionId, props } = params;
  const activityRef = useRef<LiveActivity<WorkoutActivityProps> | null>(null);
  const lastPropsRef = useRef<WorkoutActivityProps | null>(null);

  useEffect(() => {
    if (!enabled || !sessionId || !props) return;

    if (!activityRef.current) {
      try {
        // Adopta una instancia ya viva (remount de la pantalla al volver a
        // "Continuar Entrenamiento", o Fast Refresh) en vez de arrancar una
        // Live Activity duplicada para la misma sesión.
        const existing = WorkoutActivity.getInstances();
        activityRef.current = existing[0] ?? WorkoutActivity.start(props, buildActivityDeepLink(sessionId));
        lastPropsRef.current = props;
      } catch {
        activityRef.current = null;
      }
      return;
    }

    if (shouldUpdateActivity(lastPropsRef.current, props)) {
      lastPropsRef.current = props;
      try {
        activityRef.current.update(props).catch(() => {});
      } catch {
        // Sin efecto — la próxima transición real lo vuelve a intentar.
      }
    }
  }, [enabled, sessionId, props]);

  // Volver atrás sin terminar el entrenamiento NO debe llamar a `end()` —
  // es la contraparte del invariante que hace funcionar la burbuja de
  // reanudar (la sesión sigue "en curso" hasta Terminar o Descartar). Por
  // eso no hay ningún cleanup en el efecto de arriba: el ref sobrevive al
  // desmontaje y la próxima vez que se entra a esta pantalla se adopta la
  // misma instancia en vez de crear otra.
  const end = () => {
    if (!activityRef.current) return;
    try {
      activityRef.current.end("immediate").catch(() => {});
    } catch {
      // Ya no hay nada que limpiar del lado de JS.
    }
    activityRef.current = null;
    lastPropsRef.current = null;
  };

  return { end };
}
