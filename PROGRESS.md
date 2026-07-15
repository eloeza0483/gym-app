# Gym Progression Tracker - Progress Log

## 📌 Estado Actual del Proyecto
La aplicación cuenta con el entorno de desarrollo móvil inicial configurado en **Expo SDK 57 (React Native 0.86)**, corriendo en el simulador nativo de iOS (Xcode). El motor de estilos está integrado con **NativeWind v4** (bajo Tailwind CSS v3) y la persistencia local está lista con **MMKV**.

---

## 🛠️ Tareas Completadas

### 1. Entorno de Desarrollo y Estilos
- [x] Inicializar app de Expo con TypeScript (SDK 57).
- [x] Enlazar las herramientas de línea de comandos de Xcode (`xcode-select`).
- [x] Instalar y configurar **react-native-mmkv** para la persistencia local síncrona.
- [x] Instalar y configurar **NativeWind v4** + **Tailwind CSS v3** en Metro Bundler.
- [x] Corregir la ruta del compilador y el nombre de la función en `metro.config.js` (`withNativeWind`).
- [x] Resolver la dependencia puente de estilos (`react-native-css-interop`).
- [x] Validar estilos renderizando una pantalla de bienvenida premium para **GYMTRACK** en `src/app/index.tsx`.
- [x] Instalar **@react-native-community/netinfo** y crear el hook de red personalizado en `src/hooks/useNetwork.ts`.

### 2. Estructura y Tipos (TypeScript)
- [x] Crear arquitectura limpia de carpetas en `src/` (`interfaces/`, `database/`, `services/`, `utils/`, `features/`).
- [x] Definir interfaces base de usuarios y perfiles en `src/interfaces/user.ts` (Roles de Profesional y Relaciones).
- [x] Definir interfaces base de entrenamientos y series reales en `src/interfaces/workout.ts`.
- [x] Instalar **Axios** y configurar el cliente de servicios en `src/services/api.ts` para la conexión con el backend.
- [x] Estructurar el ruteador de **Pila (Stack)** en el layout raíz y la navegación por **Pestañas (Tabs)** independientes para el Alumno `(student)` y el Entrenador `(coach)`.

---

## 🚀 Próximos Pasos
Cuando retomemos el proyecto, continuaremos con:

- [ ] **Paso 1: Lógica de Sesión y Autenticación con MMKV (Guards)**
  - Guardar el rol seleccionado (`student` o `coach`) en **MMKV** al hacer clic en los botones de Login.
  - Configurar el layout raíz `src/app/_layout.tsx` para que lea este rol de MMKV y redirija automáticamente al usuario a su panel correspondiente en el inicio, actuando como un middleware de seguridad.
- [ ] **Paso 2: Biblioteca de Ejercicios Móvil (Buscador)**
  - Crear un buscador funcional en la pestaña de rutinas que busque ejercicios del catálogo local en memoria.
