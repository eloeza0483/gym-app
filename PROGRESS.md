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
- [x] Desarrollar la pantalla del creador de plantillas `src/app/(coach)/templates/create.tsx` con arquitectura de series granulares (Normal, Calentamiento, Drop Set, Al Fallo), reordenamiento dinámico de ejercicios, etiquetado de superseries y un buscador desplegable en `Modal` nativo.
- [x] Integrar `SymbolView` de `expo-symbols` para asegurar iconos nativos (SF Symbols en iOS / Material Symbols en Android).
- [x] Corregir inconsistencias de tipado preexistentes en `src/components/app-tabs.web.tsx` para garantizar que la compilación de TypeScript pase limpiamente con éxito.

### 4. Diseño de Datos y Backend (Especificación)
- [x] Benchmark de UX/producto contra Hevy y Hevy Coach, con decisiones de producto cerradas (programación en cola flexible, comunicación por comentarios contextuales, alumno con entreno libre, marca blanca ligera, cobro plano por alumno, cardio en v1, catálogo de imágenes propio generado con IA en vez de licenciar Gym Visual). Detalle completo en la bóveda de Obsidian: `Tareas/Proyectos/gym-app/01 - Benchmark Hevy - Funcionalidades y Mejoras.md`.
- [x] Corregidos los 3 huecos bloqueantes del esquema SQL detectados en el benchmark: se agregaron `student_programs` + `program_days` (cola de rutinas asignadas al alumno), se separó `template_sets` de `template_exercises` para soportar series Normal/Calentamiento/Drop/Al Fallo y superseries en la base (antes solo existían en la UI del creador de plantillas), y `session_sets`/`exercises` ahora soportan los 4 tipos de tracking (peso×reps, duración, peso corporal/asistido, distancia) vía `tracking_type`.
- [x] Corregidos los 5 huecos graves: `personal_records` ahora es un log histórico por 3 criterios (`max_weight` / `est_1rm` / `volume`) en vez de un valor único sobrescribible; `workout_sessions` tiene `client_uuid` para sincronización idempotente; el contrato de `POST /sync-workout` ya no recibe `student_id` en el body (se deriva del JWT, corrige un IDOR); se documentó el esquema de autenticación (JWT de acceso corto + refresh token) en `SPECIFICATION.md` sección 4.
- [x] `ARCHITECTURE.md` actualizado: el offline-first queda acotado al flujo `(student)` — el Coach no lo necesita (decisión de producto 2026-08-02), MMKV en el Coach es solo caché de lectura.
- [x] `src/interfaces/user.ts` y `src/interfaces/workout.ts` actualizados para reflejar el nuevo esquema (`ProfessionalProfile.brand_color/logo_url`, `TrackingType`, `StudentProgram`, `ProgramDay`, `Comment`, `PersonalRecord` rediseñado). Cambios aditivos — `npx tsc --noEmit` pasa limpio, nada del código existente se rompió.

---

## 🚀 Próximos Pasos
Cuando retomemos el proyecto, continuaremos con:

- [ ] **Paso 1: Gestión de Alumnos y Control de Acceso Híbrido (students.tsx)**
  - Diseñar la pantalla de "Mis Alumnos" en el panel de Coach.
  - Implementar la lógica híbrida de estados: Activo (Digital), Activo (Efectivo), Pausado (Vencido).
  - Agregar controles interactivos para que el Coach pueda pausar o activar manualmente a un alumno (pagos en efectivo) o forzar la pausa de una suscripción digital.
  - Añadir el Switch para activar/desactivar la Progresión Automática (Auto-Progression Pilot) individual por cliente.
  - Diseñar un banner informativo con el código de invitación único para compartir.
- [x] **Paso 1.5: Asignación de Programa (nuevo, desbloqueado por el rediseño del esquema)** — hecho y verificado 2026-08-02.
  - `src/app/(coach)/programs/assign.tsx`: el Coach arma la cola de un alumno (`StudentProgram` + `ProgramDay[]`) eligiendo plantillas ya creadas (repetibles), reordenando y guardando en MMKV.
  - `src/app/(coach)/(tabs)/students.tsx` lee `student_programs`/`program_days` reactivamente y muestra "Día N de M" + botón Cambiar Programa.
  - Verificado en simulador iOS: Alumnos → Asignar Programa → agregar "TEST" dos veces (cola repetible) → Guardar → tarjeta de Ana Morales pasa a "Programa de Ana Morales — DÍA 1 DE 2".
  - Pendiente para después: `professional_id: "coach-1"` está hardcodeado en `assign.tsx` (placeholder hasta que exista auth real).
- [x] **Paso 1.6: Home del Alumno con lógica real + rebrand de paleta** — hecho y verificado 2026-08-02.
  - `src/app/(student)/home.tsx` ya no es un placeholder: lee `student_programs`/`program_days` de MMKV, resuelve el programa activo del alumno y la siguiente rutina de la cola por `current_position` (circular — si se pasa del total, envuelve al día 1), busca la plantilla en `routine_templates` y muestra nombre, "Día N de M" y lista de ejercicios con series objetivo.
  - `CURRENT_STUDENT_ID = "student-1"` hardcodeado en `home.tsx` (mismo patrón placeholder que `coach-1`, hasta que exista login real).
  - Botón "Comenzar Entrenamiento" muestra un aviso "Próximamente" — el Modo Entrenamiento real (registro de series en vivo) sigue pendiente en el roadmap de producto, no se construyó en este paso.
  - Se crearon `src/app/(student)/active-workout.tsx` y `src/app/(student)/progress.tsx` como placeholders mínimos: `_layout.tsx` ya declaraba esas dos pestañas pero los archivos no existían (expo-router lanzaba warning "Route is extraneous" y la pestaña quedaba rota al tocarla). Solo texto "Próximamente", sin lógica.
  - **Rebrand completo de paleta** (pedido explícito del usuario, no solo para la pantalla nueva): color de marca pasó de `emerald` a azul cian `#27C8F5`, y los fondos de `neutral` (grisáceo) a negros puros. Se agregaron los tokens `brand` (50–950) e `ink` (700–950) en `tailwind.config.js` y se reemplazó `emerald-*`→`brand-*`, `neutral-800/900/950`→`ink-800/900/950` en **todas** las pantallas ya existentes del Coach (Alumnos, Plantillas, Asignar Programa, Dashboard, Ajustes, Login) para mantener consistencia visual inmediata. Los grises de texto (`neutral-300/400/500`) se dejaron sin tocar a propósito (siguen siendo legibles y acromáticos, no formaban parte del pedido). También se actualizaron los hex sueltos de iconos SF Symbols (`#10b981`→`#27C8F5`, `#09090b`→`#000000`), el splash animado (`animated-icon.tsx`) y los colores de `app.json` (ícono/splash de iOS y Android).
  - Bug encontrado y corregido durante la verificación: la plantilla de prueba "TEST" tiene un ejercicio de datos legacy sin campo `id` (solo `exercise_id`/`target_sets`, de antes del rediseño del esquema) — causaba un warning de React por `key` duplicada/undefined al listarlo en `home.tsx`. Se resolvió con `key={ex.id || \`${idx}-${ex.exercise_id}\`}`.
  - Verificado en simulador iOS de punta a punta: login → Coach asigna programa a Ana Morales → logout → login como Alumno → `home.tsx` muestra "Programa de Ana Morales — Día 1 de 2", plantilla "TEST" con su ejercicio y series → las 3 pestañas del Alumno (Inicio/Entrenar/Progreso) navegan sin warnings ni pantallas rotas.
- [ ] **Paso 2: Biblioteca de Ejercicios Móvil para Alumnos (Buscador)**
  - Crear un buscador funcional en la pestaña de rutinas de los alumnos que consuma el catálogo local y permita ver los detalles de ejecución.
- [x] **Paso 3: Barra de navegación multiplataforma del Alumno** — hecho y verificado 2026-08-02.
  - `(student)/_layout.tsx` migrado de `<Tabs>` (JS, plano) a `expo-router/unstable-native-tabs` (`NativeTabs`), el mismo componente que ya usaba el Coach — **Liquid Glass** en iOS / **Material Design 3** en Android, iconos duales `sf`/`md` (Inicio: house, Entrenar: dumbbell, Progreso: chart.line.uptrend.xyaxis).
  - Se detectó que el tint azul que ya se veía en la barra del Coach era el azul de sistema por defecto de iOS (no algo configurado) — se fijó explícitamente `iconColor`/`labelStyle` con el azul de marca `#27C8F5` en **ambas** barras (Coach y Alumno) para que sea intencional, no accidental.
  - `src/constants/theme.ts` (paleta separada que consume `NativeTabs`, no tocada en el rebrand anterior): `backgroundElement`/`backgroundSelected` del modo oscuro pasaron de gris carbón a la escala de negro puro (`#141414`/`#1F1F1F`), igual que `ink-800`/`ink-700` en Tailwind.
  - Verificado en simulador iOS: las 3 pestañas (Inicio/Entrenar/Progreso) navegan con el "glass pill" nativo y el azul de marca en el ítem activo, igual que Panel/Alumnos/Plantillas/Ajustes del Coach.
- [ ] **Paso 4: Tests unitarios**
  - Añadir pruebas unitarias para el creador de plantillas y la lógica del almacenamiento local.
- [x] **Paso 5: Documentación de Arquitectura** — hecho 2026-08-02, ver sección 4 de Tareas Completadas arriba.
- [x] **Paso 6: Modo Entrenamiento (Workout Mode)** — hecho y verificado 2026-08-03.
  - `src/app/(student)/` se reestructuró al mismo patrón que `(coach)`: `home.tsx`/`active-workout.tsx`/`progress.tsx` + el `NativeTabs` se movieron a `(student)/(tabs)/`, y el nuevo `(student)/_layout.tsx` es un `Stack` que además apila `workout/active` encima de las pestañas. Se corrigieron las 2 referencias hardcodeadas a la ruta vieja (`src/app/index.tsx` y `src/app/_layout.tsx`) que apuntaban a `/(student)/home`.
  - `src/utils/workoutSession.ts` (nuevo): `findIncompleteSession`, `createWorkoutSession` (crea `WorkoutSession`+`SessionExercise[]`+`SessionSet[]` desde una `RoutineTemplate`, tolerando plantillas legacy sin `sets[]` granular), `finishWorkoutSession` (marca `completed_at` y avanza `current_position` +1), `loadWorkoutData`, `updateSessionSet`.
  - `src/app/(student)/workout/active.tsx` (nuevo): pantalla real de registro — series editables (peso/reps, o asistencia/reps, duración o distancia según `tracking_type` del ejercicio), checkbox de completado por serie con persistencia inmediata a MMKV, cronómetro de transcurrido + banner de descanso derivados de timestamps (un solo `setInterval` compartido, no se desincroniza si la app pasa a segundo plano), botón "Terminar Entrenamiento" con confirmación si quedan series sin marcar.
  - `home.tsx` ("Comenzar Entrenamiento") y `(tabs)/active-workout.tsx` ("Continuar Entrenamiento" si hay sesión en curso) ya crean/retoman sesiones reales en vez de mostrar un `Alert` placeholder.
  - `CURRENT_STUDENT_ID` se centralizó en `src/constants/students.ts` (antes duplicado).
  - `src/constants/exercises.ts`: `ex-6` (Dominadas) ahora declara `tracking_type: "bodyweight_assisted"` para poder probar esa rama de UI en vivo — antes los 11 ejercicios del catálogo caían todos en el default `weight_reps`. Las ramas `duration`/`distance` quedan sin dato real de catálogo para probarlas (corte de alcance explícito).
  - Verificado en simulador iOS de punta a punta: Inicio → Comenzar Entrenamiento → se crea la sesión → se registra y marca la serie 1 (persistido en MMKV) → salir a medio entrenamiento → pestaña Entrenar detecta la sesión incompleta y ofrece "Continuar Entrenamiento" → se retoma la misma sesión (no crea una duplicada) → Terminar Entrenamiento con series sin marcar dispara el `Alert` de confirmación → al confirmar, `completed_at` se guarda y el programa avanza a "Día 2 de 2" en Inicio.
  - Cortes de alcance explícitos, no construidos: detección de Récords Personales, agrupación visual de superseries, haptics/vibración, motor de sincronización, entrenamiento libre ("freestyle").
- [x] **Paso 7: Workout Mode con mejoras inspiradas en Hevy** — hecho y verificado 2026-08-03.
  - Barra de stats en vivo bajo el header (Duración / Volumen / Series completadas-de-total), calculada con `useMemo` sobre `groups` — el Volumen suma `peso×reps` de series completadas con `tracking_type` "weight_reps", **excluyendo series de calentamiento** (mismo criterio que ya usa el esquema para excluir warmups de los PRs).
  - Columna "Anterior" por serie: nuevo helper `getPreviousPerformanceForExercise(studentId, exerciseId)` en `workoutSession.ts` — busca la sesión completada más reciente que haya incluido ese ejercicio. Se llama **una sola vez por ejercicio** al cargar la pantalla (estado `previousByExercise`), no en cada render de fila, para no re-escanear el historial en cada tecla.
  - Fila de serie rediseñada a formato tabla (SERIE / ANTERIOR / columnas según tipo / ✓), con una tabla de configuración `TRACKING_FIELDS` que colapsa lo que antes eran 4 bloques JSX duplicados por `tracking_type`.
  - "+ Agregar Serie" por ejercicio (`addSessionSet`, numera la serie según las de *ese* ejercicio, no el arreglo global) y "+ Agregar Ejercicio" (`addExerciseToSession` + modal buscador sobre `EXERCISES_CATALOG`, mismo patrón que el picker de `assign.tsx`) — permiten desviarse de lo planeado por el Coach durante el entrenamiento.
  - "Descartar Entrenamiento" (`discardWorkoutSession`, botón rojo con `Alert` destructivo) — borra la sesión y sus ejercicios/series de MMKV por completo. A diferencia de Terminar, **no avanza `current_position`** — la rutina queda pendiente para un intento real.
  - Verificado en simulador iOS: Volumen/Series se actualizan en vivo al marcar una serie con peso/reps reales (60kg×10 → "600 kg", "1/3"); "+ Agregar Serie" agrega la serie #4 y actualiza el contador a "1/4"; "+ Agregar Ejercicio" con "Dominadas (Pull Ups)" agrega la tarjeta con las columnas correctas para `bodyweight_assisted` (ASIST./REPS en vez de KG/REPS); "Descartar Entrenamiento" confirma con `Alert`, borra la sesión de MMKV (confirmado leyendo la última escritura del archivo MMKV — la primera coincidencia de texto en el archivo puede ser una copia vieja sin compactar, hay que mirar la última ocurrencia) y NO avanza "Día X de Y" en Inicio.
  - Cortes de alcance explícitos: sin detección de PRs en la columna "Anterior" (solo referencia histórica), sin botón de "Ajustes" del entrenamiento, sin minimizar la pantalla para navegar a otra pestaña mientras se entrena.
- [x] **Paso 8: Vista enfocada de una serie a la vez + descanso configurable + borrar series + foto del ejercicio** — hecho y validado por el usuario 2026-08-04.
  - `src/app/(student)/workout/active.tsx` reescrito por completo: reemplaza el ScrollView de tarjetas apiladas por una tarjeta grande de UNA serie a la vez. Puntero `currentStepId: string | null` (id de la `SessionSet`, nunca un índice numérico — evita que quede apuntando a una serie borrada). `steps = useMemo(groups.flatMap(...))`. Al marcar completa, avanza sola a la siguiente (auto-advance); flechas Anterior/Siguiente para retroceder y corregir — **validadas por el usuario, funcionan**.
  - Tarjeta grande: foto del ejercicio o placeholder (`image_url`/`gif_url` — hoy ningún ejercicio del catálogo tiene media real, así que el placeholder es el caso normal), "Serie X de Y" dentro de ese ejercicio, "Anterior" de esa serie exacta, inputs grandes, botón circular grande de completar, ícono de borrar esta serie (`deleteSessionSet`, en `workoutSession.ts` — si el ejercicio se queda sin series también se borra de `session_exercises`), ícono "+ Serie".
  - Miniatura del "Siguiente" ejercicio (píldora arriba a la derecha de la tarjeta).
  - Botón "Descanso" manual en la tarjeta (arranca el countdown sin necesidad de completar la serie, con default de 60s si no hay nada planeado ni override) — confirmado funcionando en simulador.
  - Ícono de reloj en la cabecera abre un modal con chips 30/60/90/120s para un override de descanso a nivel sesión, que pisa el valor planeado por el Coach mientras esté activo — **validado por el usuario, funciona**.
  - Coach: campo "Descanso (seg)" en `templates/create.tsx` por ejercicio (`handleUpdateRestSeconds`, mismo molde que `handleToggleSuperset`) — alimenta `TemplateExercise.rest_seconds`.
  - **Decisión de producto 2026-08-04:** se quitó "Agregar Ejercicio" a mitad de entrenamiento (el alumno no debe desviarse de la rutina que armó el coach) — se eliminó `handleSelectExercise`, el modal buscador de `EXERCISES_CATALOG`, el botón del pie y el del estado vacío. "+ Agregar Serie" sí se mantiene (el alumno puede hacer más series de lo planeado, no ejercicios distintos). `addExerciseToSession` queda sin uso en `src/utils/workoutSession.ts` (no se borró la función, solo dejó de invocarse). El estado vacío (rutina sin series) ahora solo indica "consulta a tu coach", sin acción.
  - `npx tsc --noEmit` limpio después del recorte.
