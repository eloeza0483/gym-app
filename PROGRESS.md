# Gym Progression Tracker - Progress Log

## 📌 Estado Actual del Proyecto
La aplicación cuenta con el entorno de desarrollo móvil inicial configurado en **Expo SDK 57 (React Native 0.86)**, corriendo en el simulador nativo de iOS (Xcode). El motor de estilos está integrado con **NativeWind v4** (bajo Tailwind CSS v3) y la persistencia local está lista con **MMKV**. Además, la guardia de sesión basada en MMKV ya está operativa y redirige al usuario al panel correspondiente (coach o student) al iniciar la app.
Se ha completado la gestión de plantillas de entrenamiento para el entrenador (Coach), incluyendo el listado de plantillas dinámico y el creador de rutinas interactivo con acordeones y buscador.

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

### 3. Módulo de Plantillas (Coach)
- [x] Instalar la skill de diseño premium `ui-ux-pro-max` y definir el sistema de diseño del proyecto (`MASTER.md`).
- [x] Crear catálogo de ejercicios base en `src/constants/exercises.ts` para posibilitar búsquedas locales offline-first.
- [x] Modificar el listado de plantillas de coach `src/app/(coach)/templates/index.tsx` para leer rutinas de MMKV de forma reactiva.
- [x] Desarrollar la pantalla del creador de plantillas `src/app/(coach)/templates/create.tsx` implementando un buscador interactivo por categorías y un acordeón colapsable para configurar series, repeticiones y RPE de forma táctil y fluida.
- [x] Integrar `SymbolView` de `expo-symbols` para asegurar iconos nativos (SF Symbols en iOS / Material Symbols en Android).
- [x] Corregir inconsistencias de tipado preexistentes en `src/components/app-tabs.web.tsx` para garantizar que la compilación de TypeScript pase limpiamente con éxito.

---

## 🚀 Próximos Pasos
Cuando retomemos el proyecto, continuaremos con:

- [ ] **Paso 1: Gestión de Alumnos y Control de Acceso Híbrido (students.tsx)**
  - Diseñar la pantalla de "Mis Alumnos" en el panel de Coach.
  - Implementar la lógica híbrida de estados: Activo (Digital), Activo (Efectivo), Pausado (Vencido).
  - Agregar controles interactivos para que el Coach pueda pausar o activar manualmente a un alumno (pagos en efectivo) o forzar la pausa de una suscripción digital.
  - Añadir el Switch para activar/desactivar la Progresión Automática (Auto-Progression Pilot) individual por cliente.
  - Diseñar un banner informativo con el código de invitación único para compartir.
- [ ] **Paso 2: Biblioteca de Ejercicios Móvil para Alumnos (Buscador)**
  - Crear un buscador funcional en la pestaña de rutinas de los alumnos que consuma el catálogo local y permita ver los detalles de ejecución.
- [ ] **Paso 3: Barra de navegación multiplataforma del Alumno**
  - Asegurar que la barra siga **Material Design 3** en Android y **Liquid Glass** en iOS, migrando `(student)/_layout.tsx` a `expo-router/unstable-native-tabs` con iconos duales (`sf`/`md`).
- [ ] **Paso 4: Tests unitarios**
  - Añadir pruebas unitarias para el creador de plantillas y la lógica del almacenamiento local.
- [ ] **Paso 5: Documentación de Arquitectura**
  - Actualizar `ARCHITECTURE.md` para reflejar el flujo de datos del módulo de Coach y las decisiones de diseño móvil nativo.
