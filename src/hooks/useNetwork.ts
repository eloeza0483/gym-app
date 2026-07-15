import NetInfo from "@react-native-community/netinfo";
import { useEffect, useState } from "react";

export function useNetwork() {
  // Inicializamos en true para no bloquear la app en el primer renderizado
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const [isWifi, setIsWifi] = useState<boolean>(false);
  const [connectionType, setConnectionType] = useState<string | null>(null);

  useEffect(() => {
    // 1. Consultamos el estado de red inicial inmediatamente
    NetInfo.fetch().then((state) => {
      setIsConnected(state.isConnected);
      setIsWifi(state.type === "wifi");
      setConnectionType(state.type);
    });

    // 2. Nos suscribimos a los cambios de red en tiempo real
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected);
      setIsWifi(state.type === "wifi");
      setConnectionType(state.type);
    });

    // 3. Limpieza de la suscripción nativa al desmontar el hook
    return () => {
      unsubscribe();
    };
  }, []);

  return {
    isConnected,
    isWifi,
    connectionType,
  };
}
