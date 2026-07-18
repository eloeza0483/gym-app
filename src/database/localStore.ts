import { createMMKV } from "react-native-mmkv";
// Inicializamos la instancia única de almacenamiento local (Singleton)
export const storage = createMMKV();

export const localStore = {
  set: (key: string, value: any): void => {
    try {
      if (typeof value === "object") {
        storage.set(key, JSON.stringify(value));
      } else {
        storage.set(key, value);
      }
    } catch (error) {
      console.error(`Error guardando en MMKV con la clave [${key}]:`, error);
    }
  },

  getString: (key: string): string | undefined => {
    return storage.getString(key);
  },

  getObject: <T>(key: string): T | null => {
    try {
      const value = storage.getString(key);
      return value ? (JSON.parse(value) as T) : null;
    } catch (error) {
      console.error(
        `Error parseando JSON de MMKV con la clave [${key}]:`,
        error,
      );
      return null;
    }
  },

  delete: (key: string): void => {
    storage.remove(key);
  },

  clearAll: (): void => {
    storage.clearAll();
  },
};
