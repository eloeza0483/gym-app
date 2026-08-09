# Estado del proyecto — gym-app

> **Este archivo responde dos cosas: dónde está el proyecto y qué sigue.** Es lo que se lee al abrir una sesión.
>
> El *por qué* de lo ya construido (decisiones de producto, recortes de alcance, bugs que costaron encontrar) vive en `HISTORY.md`, indexado por módulo. **Antes de modificar una pantalla que ya existe, busca su sección ahí** — hay decisiones que se revertirían sin querer.

---

## 📌 Dónde está el proyecto

Expo SDK 57 (React Native 0.86) + NativeWind v4 + MMKV. **Sin backend: todo local-first vía MMKV.** Guardia de sesión por MMKV que redirige a Coach o Student al abrir.

**Coach** — gestión de plantillas completa, gestión de alumnos (estado de acceso, pausa/reactivación, código de invitación), asignación de programas por cola. **Dashboard real (Paso 18, 2026-08-07):** alumnos activos, quién entrenó esta semana, quién necesita atención, accesos rápidos, más las progresiones que llegaron a su tope. **Ajustes real (Paso 19, 2026-08-07):** rol profesional (Entrenador/Nutriólogo) y bio editables, logout integrado. **Auto-Progresión real (Paso 20, 2026-08-08):** reglas por (alumno, rutina, ejercicio) con incremento en kg o %, cadencia semanal/quincenal/mensual y tope que dispara alerta.

**Student** — Home con la siguiente rutina de la cola, Workout Mode completo (registro serie por serie, descanso, animaciones, haptics, **peso objetivo precargado cuando hay auto-progresión**), biblioteca de ejercicios de solo lectura, navegación nativa de 3 pestañas (Inicio/Progreso/Perfil), Perfil editable. **Progreso real (Paso 17, 2026-08-07):** historial de sesiones, récords personales y evolución de carga por ejercicio con gráfica.

**Sistema de diseño** — Paso 14 cerrado: tokens, Inter embebida y 13 primitivos en `src/components/ui/` (barril en `index.ts` — importa siempre desde ahí). **Paso 15 cerrado (2026-08-07):** las 15 pantallas migradas a primitivos. **Paso 16 cerrado (2026-08-07):** bottom sheets nativos, swipe-to-action y skeletons. **Paso 21 cerrado (2026-08-08):** color de acento elegible por cada usuario (7 presets, Coach y Alumno independientes) vía CSS vars de NativeWind, más calendario de actividad y saludo variable en el Home del alumno.

**Tests** — 118 tests (Jest + `jest-expo`), `npm test`. `tsc --noEmit` limpio.

---

## 🎯 Qué sigue

### Paso 14 — Fundación del sistema de diseño (cerrado 2026-08-07)

Lo motivó este diagnóstico: el repo **no tenía ni un solo componente de UI reutilizable**. Todo inline → el header "Cancelar/título/Guardar" copiado **7 veces**, la tarjeta `bg-ink-900 border border-ink-800` **19 veces** con 4 radios y 6 paddings distintos, el botón primario con **3 geometrías**, y **5 implementaciones** del mismo empty state. Sin arreglar eso, cada cambio visual hay que hacerlo en N lugares.

- **14.1 Tokens** — `src/theme/tokens.ts` como fuente única de los ~60 hex que NativeWind no puede estilar, con alias semánticos. `src/theme/nativeTabs.ts` deduplica el tema de las dos barras.
- **14.2 Limpieza** — 12 archivos muertos del template de Expo borrados, junto con el segundo sistema de color paralelo de `constants/theme.ts`.
- **14.3 Tipografía** — Inter embebida nativamente, 4 pesos, con las ~130 clases `font-*` existentes intactas.
- **14.4 Primitivos** — 11 componentes en `src/components/ui/`, con barril en `index.ts`. `safeHaptic` extraído a `src/utils/haptics.ts` junto a atajos por intención (`haptics.selection/medium/success…`).
- **14.5 Arreglos** — `gap-*` en vez de `space-x/y-*` (que no funcionan), `GestureHandlerRootView` en la raíz, `TAB_BAR_CLEARANCE` compartido, tab bar dark-only.

### Paso 15 — migrar las 15 pantallas a los primitivos (cerrado 2026-08-07)

*Es el paso donde el cambio visual se vuelve evidente.*

**Hecho — `(student)/exercises/library.tsx`** (1 de 15). Migrada a `Screen`, `ScreenHeader` (`stacked`), `SearchBar`, `Card`, `EmptyState` y `PressableScale`, más el empty state que le faltaba (búsqueda sin resultados dejaba la pantalla en blanco). Verificada en simulador.

Esa primera migración **destapó un bug de fondo en `PressableScale`**: NativeWind descartaba su `className` en silencio y todo lo tocable salía sin fondo ni borde. Está arreglado y documentado en `HISTORY.md` → *Primitivos de UI*; léelo antes de tocar ese archivo.

**Hecho — `(student)/(tabs)/home.tsx`** (2 de 15). Migrada a `Screen`, `ScreenScrollView`, `Card` (`padding="lg" radius="xl"`), `Button` y `EmptyState`; el botón de lupa del header pasó de `TouchableOpacity` a `PressableScale`. El header propio (etiqueta "Hoy" + saludo grande) **no** usa `ScreenHeader` — su orden (label chico arriba, título grande abajo) es inverso al variant `tab` de `ScreenHeader` (título grande arriba, subtítulo chico abajo), así que se dejó inline a propósito. Verificada en dispositivo físico (tap de lupa navega a la biblioteca correctamente).

**Nota de entorno (2026-08-07):** si el iPhone físico da "No script URL provided" al abrir la app aunque diga estar en la misma red que el Mac, revisa si está en 5GHz — algunos routers aíslan 5GHz de 2.4GHz en subredes distintas. Cambiar el iPhone a la banda de 2.4GHz lo resolvió.

**Hecho — `(student)/(tabs)/profile.tsx`** (3 de 15). Migrada a `Screen`, `ScreenScrollView`, `Card`, `Button` (input de nombre) y `PressableScale` (foto, "Cambiar Foto", cerrar sesión). El botón "Guardar" pasó de estado manual (`bg-ink-800/60` + `text-neutral-600` cuando deshabilitado) al `disabled` estándar de `Button` (opacidad 40% sobre `bg-brand-500`) — mismo criterio que el resto del sistema. El botón de cerrar sesión se dejó con estilo custom (`PressableScale` + clases propias) en vez del `Button` variant `destructive`, porque ese variant (`bg-red-500/10`) no coincide con el tratamiento original (`bg-ink-900` con ícono/texto rojo) — no se forzó el primitivo donde cambiaba el diseño visual.

**Hecho — `(student)/exercises/[id].tsx`** (4 de 15). Migrada a `Screen`, `ScreenHeader` (`stacked`, solo con acción "Cerrar", sin título), `ScreenScrollView`, `ExerciseThumb` (reemplaza el bloque `Image`/`SymbolView` duplicado), `Pill` (los 3 chips de categoría/equipo/músculo) y `EmptyState` (`centered`) para "Ejercicio no encontrado". `Pill` variant `neutral` (`bg-ink-800/80`) no es pixel-igual al `bg-ink-900` original de los chips — es la variante canónica del primitivo, la diferencia es mínima y consistente con el resto de la app.

**Verificado en dispositivo físico.** Único ajuste tras la prueba: `handleSaveName` no cerraba el teclado al guardar (regresión de quitar el `TouchableOpacity` que perdía el foco al tocar fuera) — se agregó `Keyboard.dismiss()` explícito. Detalle de ejercicio verificado sin incidentes.

**Hecho — Coach completo: `(tabs)/templates/index.tsx`, `(tabs)/students.tsx`, `programs/assign.tsx`, `templates/create.tsx`.** Sesión única, verificada de punta a punta en simulador con un flujo real: crear plantilla → asignarla a Ana Morales → confirmar que aparece en su Home.

Dos primitivos nuevos, extraídos de duplicación real (no anticipada):
- **`Chip`** (`src/components/ui/Chip.tsx`) — los chips de categoría estaban palabra por palabra en `library.tsx` (Alumno) y `templates/create.tsx` (Coach). `library.tsx` se retocó también para consumirlo.
- **`ReorderControls`** (`src/components/ui/ReorderControls.tsx`) — el bloque chevron-arriba/abajo/basura estaba palabra por palabra en `programs/assign.tsx` (cola de rutinas) y `templates/create.tsx` (lista de ejercicios).

Recorte de alcance explícito en `templates/create.tsx`: el estado "ya agregado" del catálogo de ejercicios (antes `bg-ink-900/40` + `border-ink-800/60`) se dejó de diferenciar por fondo de tarjeta — pisar el `bg-ink-900`/`border-ink-800` de `Card` por `className` cae en el mismo problema de orden-de-cascada de NativeWind que ya documentó `PressableScale`. El check verde vs. "+" en el ícono ya comunica el estado; ver el comentario en el código.

Dos botones se dejaron **fuera** del sistema a propósito, mismo criterio que el logout de `profile.tsx`: el "Listo" en pastilla de los dos modales (`assign.tsx`, `templates/create.tsx`) y "Añadir Serie" en `templates/create.tsx` — ninguno de los 4 variants de `Button` reproduce su combinación específica de color/forma sin cambiar el diseño original.

**Cierre — `index.tsx` de arranque y `workout/active.tsx` (parcial).** `index.tsx`: los tres emojis (🏋️‍♂️/⚡/📈) pasaron a `SymbolView`, las dos tarjetas de beneficio a `Card`, y los dos CTA a `Button` (`primary`/`secondary`). `workout/active.tsx` (1200+ líneas) se migró **solo en header, botones y tarjetas**, tal como estaba planeado — su lógica de animación no se tocó. Detalle de qué se migró y qué se dejó fuera a propósito (el círculo de completar serie, el accesorio de teclado) en `HISTORY.md` → *Workout Mode*.

### Paso 16 — patrones móviles (cerrado 2026-08-07)

- **Bottom sheets.** Los dos `Modal presentationStyle="pageSheet"` (catálogo de ejercicios en `templates/create.tsx`, selector de plantillas en `programs/assign.tsx`) pasaron a rutas del Stack de `(coach)` (`templates/exercise-picker.tsx`, `programs/template-picker.tsx`) con `presentation: "formSheet"` + `sheetAllowedDetents` — drag y snap points nativos reales, primer uso de `formSheet` en el repo. Como expo-router no tiene forma de devolver datos de una ruta hija a la padre, el estado en edición (`selectedExercises`/`queue`) se sincroniza vía una key MMKV "borrador" (`template_draft_exercises`, `program_draft_queue`): la pantalla padre la limpia al montar (lazy initializer), la escribe antes de abrir el sheet, y la relee en `useFocusEffect` al volver — cubre tanto "Listo" como el gesto nativo de arrastrar hacia abajo. Detalle en `HISTORY.md` → *Módulo de Plantillas* y *Asignación de Programa*.
- **Swipe-to-action**, primitivo nuevo `SwipeableRow` (`src/components/ui/SwipeableRow.tsx`) sobre `react-native-gesture-handler/ReanimatedSwipeable` (**no** el `Swipeable` clásico exportado por el índice del paquete). Tres usos: borrar plantilla en `templates/index.tsx` (nuevo, con confirmación), pausar/reactivar alumno en `students.tsx` (**reemplaza** el botón fijo que había en la tarjeta), quitar rutina de la cola en `programs/assign.tsx` (**coexiste** con `ReorderControls`, que se dejó intacto por ser compartido con `templates/create.tsx`).
- **Skeletons**, primitivo nuevo `SkeletonCard` sobre `Skeleton` (ya existía, sin usar hasta ahora). Cubre el parpadeo real de un frame entre el mount y el `useFocusEffect` que lee MMKV, en `home.tsx`, `students.tsx` y `templates/index.tsx`.
- **Recorte de alcance explícito: sin `RefreshControl`.** Las lecturas de MMKV son 100% síncronas — no hay ningún dato real que un "pull to refresh" pudiera traer sin que ya lo haga el `useFocusEffect` existente. Se revisita si algún día existe backend/sync real.

### Paso 17 — Progreso del alumno real (cerrado 2026-08-07)

Convierte el stub de 23 líneas en pantalla real. `src/utils/progressAggregation.ts` (funciones puras + 22 tests Jest, siguiendo el patrón de `templateBuilder.ts`) agrega tres cosas a partir de `workout_sessions`/`session_exercises`/`session_sets`, sin escribir ninguna key nueva en MMKV:

- **Historial de sesiones** — lista de solo lectura en el tab `Progreso`, más reciente primero.
- **Récords personales** — derivados al leer (no persistidos; `PersonalRecord`/`PersonalRecordType` siguen modelados pero sin escritor). `weight_reps` usa los 3 criterios (peso máximo, 1RM estimado por Epley, volumen); `duration`/`distance`/`bodyweight_assisted` usan un único criterio `"best"`.
- **Evolución de carga por ejercicio** — pantalla nueva `(student)/progress/exercise/[id].tsx` con gráfica (`react-native-gifted-charts`, dependencia nueva junto con `react-native-svg` + `expo-linear-gradient` — requirió rebuild nativo) y la progresión histórica de cada PR.

Cortes de alcance explícitos: sin pantalla de detalle de sesión individual (la lista no es tappable); `bodyweight_assisted` ignora el nivel de `assist_weight` al comparar reps. Detalle completo y el gotcha de `RNSVGCircle` tras Fast Refresh en `HISTORY.md` → *Progreso del Alumno (Paso 17)*.

### Paso 18 — Dashboard del Coach (cerrado 2026-08-07)

Reemplaza el stub del 👑 con un panel real. `src/utils/coachDashboard.ts` (funciones puras + 10 tests Jest, mismo patrón que `progressAggregation.ts`) deriva de `STUDENTS_ROSTER` + `student_relations` + `workout_sessions`, sin escribir ninguna key nueva:

- **Alumnos activos** y **entrenaron esta semana** (`X/Y`) — dos stat cards arriba.
- **Necesitan atención** — alumnos *activos* (los pausados se excluyen a propósito) que llevan ≥7 días sin entrenar o nunca entrenaron, ordenados de más a menos urgente. Umbral de "esta semana"/"necesita atención" es el mismo: ventana rolling de 7 días, no semana ISO — evita el corte artificial de lunes.
- **Accesos rápidos** — Nueva Plantilla, Ver Alumnos.

Verificado en simulador con datos reales del MMKV (los 3 alumnos del roster están "Pausado (Vencido)" desde una sesión anterior de prueba de swipe → el panel correctamente muestra 0/0 y "Todo al día").

### Paso 19 — Ajustes del Coach (cerrado 2026-08-07)

Reemplaza el stub del ⚙️ con `ProfessionalProfile` editable. `src/utils/professionalProfile.ts` (funciones puras + 4 tests Jest) centraliza el patrón lee-siembra-el-default que antes vivía inline en `students.tsx` (refactor pequeño: `students.tsx` ahora también lee de acá, un solo punto de verdad para la key `professional_profile`).

- **Rol profesional** — toggle Entrenador/Nutriólogo (`role_id` 1/2, constante local `ROLES`), guarda al tocar.
- **Bio** — texto libre multilínea, con el mismo patrón dirty-check + botón "Guardar" que `profile.tsx` del alumno.
- **Código de invitación** — de solo lectura, movido de banner-siempre-visible en `students.tsx` a una tarjeta acá (`students.tsx` conserva su propio banner también — no se quitó, hay dos lugares para verlo).
- **Logout integrado** con `Button variant="destructive"` (primitivo del Paso 14 que no se había usado en ningún lado todavía) en vez del `TouchableOpacity` rojo suelto del stub.

**Recorte de alcance explícito: `brand_color`/`logo_url` sin UI.** `ProfessionalProfile` los modela (marca blanca ligera) pero **ningún lado de la app los lee todavía** — ni un color picker ni un logo picker tendrían dónde reflejarse hoy. Construir esa UI ahora habría sido trabajo especulativo sin consumidor, mismo espíritu que la decisión de Paso 17 de derivar PRs sin persistirlos. Revisitar cuando el lado alumno consuma esos campos.

Verificado en simulador: bio + rol persisten entre navegaciones de tab y sobreviven un remount completo de la pantalla.

Plan detallado de los pasos 15-19: `~/.claude/plans/vectorized-stargazing-kernighan.md`. **Los 6 pasos del plan de sistema de diseño + modernización UI/UX están cerrados.**

### Paso 20 — Auto-Progresión real (cerrado 2026-08-08)

Convierte `auto_progression` —que desde el Paso 1 solo guardaba la preferencia— en un motor real. Motor puro en `src/utils/progression.ts` (37 tests), reglas en la key MMKV nueva `progression_rules`.

Lo destapó un hallazgo de fondo: **no existía ningún campo de peso objetivo en todo el modelo**, así que la salida del motor no tenía dónde aterrizar. Se agregó `planned_weight` a `SessionSet`.

- **Reglas por (alumno, rutina, ejercicio)** — incremento en kg o %, cadencia semanal/quincenal/mensual, y tope en kg o % sobre un peso de referencia. Dos pantallas nuevas: `(coach)/progression/configure.tsx` (Stack) y `rule-editor.tsx` (`formSheet`), con entrada desde una fila que aparece en la tarjeta del alumno cuando el switch está encendido.
- **Modelo de dos anclas** — el incremento parte del *último peso real* del alumno (se autocorrige si es irregular); el tope se ancla al PR capturado al crear la regla (número fijo, visible desde el día 1). Detalle en `HISTORY.md`.
- **Alerta de tope** — sección nueva "Progresiones al Límite" en el panel, más un `Pill` de aviso en la tarjeta del alumno.
- **Lado alumno** — el input de peso arranca precargado con el objetivo y aparece una pastilla "Objetivo X kg" en Workout Mode.

Cortes de alcance explícitos: solo ejercicios `weight_reps`; redondeo fijo a 2.5 kg (`PLATE_STEP_KG`), no configurable; sin historial de cambios de regla.

**Verificado end-to-end en simulador** con la sesión real de Ana (Press de Banca 60/65/55): el ancla se prellenó sola en 65 kg desde su PR, el tope calculó 75 kg en vivo, y el input del alumno arrancó en 60 kg con la pastilla "OBJETIVO 60 KG". **El salto de escalón tras cumplirse la cadencia y el congelamiento en el tope están cubiertos por los tests unitarios, no por el simulador** — habría hecho falta viajar en el tiempo una semana.

### Fix — "Cambiar Programa" no precargaba el programa existente (2026-08-08)

`(coach)/programs/assign.tsx` siempre arrancaba con la cola vacía, sea alta inicial o "cambiar programa" de un alumno que ya tenía uno activo — nunca leía `student_programs`/`program_days` al montar. Ahora el lazy initializer de `queue` busca el `StudentProgram` activo del alumno y siembra la cola (y `programName`) desde ahí; si no hay programa activo, se comporta como antes (cola vacía). De paso, botón **"Vaciar"** junto al título de la cola (solo visible con ≥1 rutina, con confirmación) — para no tener que quitar de uno en uno un programa de varios días al reemplazarlo — y un ícono de pin (cian, sin texto) en el día donde el alumno está parado realmente (mismo cálculo circular que `home.tsx`), para que el coach edite con contexto de qué está a punto de saltarse. El cambio de programa sigue siendo inmediato al guardar (no hay "programado a futuro", decisión explícita — ver `HISTORY.md`). Detalle en `HISTORY.md` → *Asignación de Programa (Coach)*.

### Paso 21 — Color de acento personal + detalles del Home del alumno (cerrado 2026-08-08)

Tres pedidos de Ernesto en una sesión: color de la app elegible por cada usuario, calendario de actividad estilo "contribution graph", y saludo variable en el Home.

- **Color de acento** — 7 presets (`src/theme/themePresets.ts`: cian/rojo/naranja/verde/azul/morado/rosa). Coach y Alumno eligen el suyo **por separado y sin relación entre sí** (decisión explícita de Ernesto) — cada uno se guarda en su propio perfil (`theme_preset` en `User`/`ProfessionalProfile`, distinto de `brand_color` de la marca blanca del Paso 19, que es para lo que ve el ALUMNO del COACH, no una preferencia personal). Picker de swatches en `(student)/(tabs)/profile.tsx` y `(coach)/(tabs)/settings.tsx`.
- **Calendario de actividad** — primitivo nuevo `ActivityHeatmap`, grid de 12 semanas sobre `getActivityByDate()` (`progressAggregation.ts`), en el Home del alumno.
- **Saludo variable** — "Buenos días/tardes/noches" según la hora, reemplaza el "Hoy" fijo del Home.

Detalle de la arquitectura de color (CSS vars de NativeWind, por qué `className` no necesitó tocarse, y el bug de `flex-1` en `PressableScale` que costó encontrar) en `HISTORY.md` → *Color de Acento Personal (Paso 21)*.

### Fix — `ActivityHeatmap` se montaba sobre `ResumeWorkoutBubble` (2026-08-08)

Reportado por Ernesto en su iPhone físico, no en simulador: con una rutina de varios ejercicios asignada (empuja el resto de la pantalla más abajo que la rutina de 1 ejercicio de Ana con la que se probó el Paso 21), la tarjeta "Tu Actividad" quedaba tapada por la burbuja flotante de "Continuar Entrenamiento", incluso haciendo scroll hasta el fondo.

Dos causas distintas, dos fixes:
- **`SCROLL_BOTTOM_INSET` (`src/theme/layout.ts`) estaba subestimado** — el `+40` original no cubría la altura real de `ResumeWorkoutBubble` (~80px) ni el `insets.bottom` que la burbuja sí suma a su posición pero este padding no. Subido a `TAB_BAR_CLEARANCE + 120`. Afecta a **todas** las pantallas con tabs y scroll, no solo Inicio del alumno.
- **`ActivityHeatmap` en sí era demasiado alta** en la posición de reposo (sin scrollear) — el padding de arriba solo ayuda una vez que se scrollea hasta el fondo, no cambia lo que se ve al abrir la pantalla. Iteró varias veces en vivo con Ernesto: probó cuadritos de 22px (le gustó con la burbuja presente, pero era el ancho lo que fallaba), luego 18px (seguía tapando con una rutina larga), hasta cerrar en **14px** — con eso la pantalla completa cabe sin scroll. `Card` bajó de `padding="lg"` a `"sm"`, y los márgenes internos (título, texto de días activos) también se recortaron.

`ActivityHeatmap` terminó con una lógica de layout más elaborada que un tamaño de cuadrito fijo: `computeGridLayout()` llena el ancho disponible al 100% (nunca deja un tercio vacío) calculando el cuadrito exacto para 8 semanas, pero si eso excede el techo de 14px, agrega columnas (más meses de historial) en vez de agrandar el cuadrito — el ancho lleno manda, la altura de la tarjeta nunca crece por encima de lo aprobado. También ganó labels de mes (flotantes, posición absoluta para no forzar wrap en columnas angostas) y de día (L/M/V) que no tenía antes.

### Backlog sin romper en pasos

Todo el backend (API REST + Postgres + motor de sync). Ver la bóveda: `Tareas/Proyectos/gym-app/00 - Resumen gym-app.md` § "Funcionalidades planeadas".

**Descubribilidad del swipe (feedback de Ernesto, 2026-08-07):** las filas con `SwipeableRow` (plantillas, alumnos, cola de rutinas) no tienen ninguna pista visual de que se pueden deslizar — sin chevron, sin borde asomado, nada. Ernesto probó la app tras el cierre del Paso 16 y no encontró la acción hasta que se le explicó. Antes de dar el patrón por bueno en más pantallas, considerar algún indicio visual (ej. un borde/sombra sutil a la derecha de la tarjeta, o un peek de 4-6px del color del `tone`).

**Android: notificación persistente con temporizador — pendiente real, no opcional.** Ernesto pidió la feature para las dos plataformas; esta rama solo cubre iOS. El mecanismo en Android es otro (foreground service + notificación con `setUsesChronometer(true)`), y **no se investigó ninguna librería concreta para SDK 57 todavía**. Rama aparte cuando llegue.

---

## 🔨 En curso — Paso 22: Live Activity de la sesión (iOS)

**Rama `feat/ios-live-activity`** (sale de `init`, que es la rama real — `main` está abandonada en 3 commits). Plan completo: `~/.claude/plans/aseguremos-nos-de-hacer-vast-eclipse.md`.

Ernesto pidió que, con una sesión de Workout Mode abierta, haya una notificación persistente con temporizador y acceso directo para volver. Hoy el único acceso es `ResumeWorkoutBubble`, que solo existe *dentro* de la app.

Decisiones tomadas: la activity vive **toda la sesión** (no solo el descanso), muestra tiempo transcurrido y cambia a cuenta regresiva al descansar; **iOS primero**; **spike antes que feature** para poder abandonar barato.

### ✅ Fase B — spike (commit `89eecbc`, compuerta pasada)

**Se puede hacer, y sin escribir Swift.** Verificado en simulador: la Live Activity aparece en la pantalla bloqueada con un contador que avanza **con la app suspendida y el teléfono bloqueado**. Ese tick es nativo (`Text(timerInterval:)` de SwiftUI), que es la propiedad de la que depende toda la feature.

`expo-widgets@57.0.8` instalado y configurado en `app.json`. La UI del widget se escribe en **TSX** con `@expo/ui/swift-ui`, no en Swift. El porqué y los gotchas, en `HISTORY.md` → *Live Activity (Paso 22)*.

### ✅ Fase C — el widget real (cerrada 2026-08-09)

`src/utils/liveActivity.ts` — mapper puro (`buildWorkoutActivityProps`, `buildNextLabel`, `shouldUpdateActivity`, `buildActivityDeepLink`), 12 tests Jest, sin imports de `expo-widgets` ni React. `src/widgets/WorkoutActivity.tsx` — un solo archivo, una sola función `'widget'`, props serializables, modo derivado de `restEndsAt !== null` (sin campo `mode`). Color de acento pasado desde `useAccentTheme()` vía props (`accentColor`/`onAccentColor`) — no hardcodeado.

El bug `1:--` del spike (SwiftUI enmascarando dígitos sin ancho reservado) se resolvió con `monospacedDigit()` + `frame({ width })` explícito en los 3 tamaños de reloj (banner/compacto/expandido). **Los anchos (150/46/90pt) son una primera estimación, no verificada visualmente todavía** — no hubo rebuild nativo en este paso; confirmar en simulador cuando la Fase D deje la activity enganchada de verdad (hoy no hay ningún botón, ni siquiera temporal, que la dispare).

Borrados `src/widgets/SpikeActivity.tsx` y los botones temporales de `(student)/(tabs)/profile.tsx` (los `SPIKE` del spike).

Detalle de decisiones (por qué el mapper resuelve nombres de ejercicio internamente en vez de recibirlos ya resueltos, y qué se dejó fuera del widget) en `HISTORY.md` → *Live Activity (Paso 22)*.

### ✅ Fase D — enganches (cerrada 2026-08-09, verificada en simulador Y en dispositivo físico)

Hook `src/hooks/useWorkoutLiveActivity.ts` (instancia en un ref, adopta vía `getInstances()` antes de `start()`, todo en try/catch). Enganches en `active.tsx`: estado nuevo `restStartedAt`, `clearRest()` extraído de los tres sitios que limpiaban el descanso por separado, `activityProps` armado con `buildWorkoutActivityProps()` desde el mismo `restContext` capturado (no recalculado), y `liveActivity.end()` en `handleFinish`/`handleDiscard`. **Volver atrás con "Salir" NO llama a `end()`** — es la contraparte del invariante que hace funcionar la burbuja de reanudar, verificado en simulador. Recuperación de huérfanas en `(student)/_layout.tsx`: si no hay ninguna `WorkoutSession` incompleta, cualquier instancia de `WorkoutActivity.getInstances()` que siga viva se termina — no hace falta cruzar por id porque el modelo solo admite una sesión incompleta a la vez.

`npx tsc --noEmit` limpio, 118 tests verdes.

**Verificación visual completada el 2026-08-09** tras el rebuild nativo pendiente (`npm run ios`): la Live Activity real (`WorkoutActivity`, no la vieja `SPIKE`) aparece en la pantalla bloqueada del simulador con el descanso corriendo. Se ajustó el padding del banner de `4pt` uniforme a `16pt`/`14pt` (horizontal/vertical) en `src/widgets/WorkoutActivity.tsx` — el contenido quedaba pegado al borde. Los 3 anchos de reloj (150/46/90pt) de la Fase C también quedaron confirmados de paso.

**Build para dispositivo físico (iPhone de Ernesto) — bloqueado y resuelto el mismo día.** `expo run:ios --device` fallaba con `Cannot create a iOS App Development provisioning profile... Personal development teams... do not support Push Notifications`. Causa: `expo-widgets` agrega el entitlement `aps-environment` (push) **incondicionalmente** — bug del plugin, ignora la opción `enablePushNotifications` (nunca configurada acá). Cuentas de Apple Developer personales no soportan esa capability. Fix: plugin local `plugins/withoutPushEntitlement.js` que borra `aps-environment` del `.entitlements`, agregado en `app.json` **antes** de `expo-widgets` en el array — el orden de ejecución real de los mods de Expo resultó invertido respecto al de registro (ver `HISTORY.md` para el detalle, contraintuitivo). Tras `expo prebuild --clean -p ios`, build y arranque en el teléfono exitosos. Detalle completo en `HISTORY.md` → *Live Activity (Paso 22)*.

### ✅ Fase E — docs (cerrada 2026-08-09)

`HISTORY.md` ya tenía el detalle de las Fases C/D/rebuild físico. Se agregó a `CLAUDE.md` el gotcha del orden de ejecución de mods de `expo-config-plugins` (el plugin que borra `aps-environment` debe registrarse **antes** de `"expo-widgets"` en el array, no después — contraintuitivo). **Con esto el Paso 22 queda cerrado end-to-end**, verificado en simulador y en el iPhone físico de Ernesto.

---

## ⚠️ Notas de entorno vigentes

**Simulador (2026-08-08, tras el spike del Paso 22):** el permiso de Live Activities **ya está concedido** para `com.eloeza0483.gymapp` (iOS lo pide la primera vez, en la pantalla bloqueada). No hay que volver a concederlo salvo que se borre la app del simulador. La sesión quedó con rol **Alumno** (Ana Morales), no Coach.

**Simulador (2026-08-09, tras verificar el código de la Fase D):** hay una Live Activity **`SPIKE` huérfana pegada en la pantalla bloqueada** (`41:--`, el bug de dígitos enmascarados de la Fase B), residuo del binario viejo — no la toca la recuperación de huérfanas de la Fase D porque es de otro `LiveActivityFactory` (nombre `"Spike"`, no `"WorkoutActivity"`), ese código ya no existe en `src/`. Se resuelve sola con el rebuild nativo pendiente (nueva instalación del `.app`, la Live Activity vieja no sobrevive a una desinstalación) — no hace falta borrar la app a mano solo por esto. La sesión de Ana también tiene, además de la real de auto-progresión, **la sesión vacía "Pecho Fuerza" (0 series) que ya documentaba el Paso 20** todavía incompleta — sirvió para probar "Salir sin terminar" de la Fase D sin tocar la sesión real; se puede descartar desde la app cuando estorbe.

**Simulador (2026-08-09, después del rebuild):** el simulador se puede quedar **`Shutdown` con la ventana de Simulator.app todavía abierta** (pantalla en negro, no bootea sola). Diagnóstico: `xcrun simctl list devices | grep -i booted` no muestra nada aunque el proceso `Simulator.app` siga vivo. Fix: `xcrun simctl boot <UDID>` y relanzar la app con `xcrun simctl launch <UDID> com.eloeza0483.gymapp` — no hace falta cerrar/reabrir Simulator.app.

**Herramienta de automatización del simulador (2026-08-09):** el espacio de coordenadas de `tap`/`swipe` de la herramienta MCP es en **puntos** (402×874 en el iPhone 17 Pro), no en píxeles de la captura de pantalla (que viene a ~2.28x esa escala). Usar coordenadas de píxel directamente hace que los taps no lleguen a ningún elemento sin dar error. Llamar `attach` primero reporta el espacio de coordenadas correcto para convertir.

**Metro tras instalar `expo-widgets` (2026-08-08):** hay que reiniciar con `npx expo start --clear`. Detalle del porqué en `HISTORY.md` → *Live Activity (Paso 22)*.

**Simulador (2026-08-08, tras verificar el Paso 20):** el estado quedó **listo para probar auto-progresión sin montar nada**:
- Plantilla **"Pecho Fuerza"** (1 ejercicio: Press de Banca con Barra, 3 series) asignada a Ana Morales como su programa activo. Su Home ya **no** está en empty state.
- **Regla de progresión activa** en Ana: Press de Banca, +2.5 kg semanal, ancla 65 kg, tope 75 kg. Como se creó el 2026-08-08, `last_increment_at` es esa fecha: **a partir del 2026-08-15 el objetivo sube solo a 67.5 kg** — sirve para ver el escalón sin tocar datos.
- Sigue en el MMKV la sesión real de Ana del Paso 17 (60kg×10, 65kg×8, 55kg×15), que es de donde el motor saca el peso base y el PR. Récords Personales e Historial siguen poblados.
- Hay además una sesión completada **vacía** (0 series marcadas) del 2026-08-08, residuo de probar que `finishWorkoutSession` no truena con el enganche nuevo. Es inofensiva para el motor (no tiene series calificantes) pero aparece en el Historial del alumno.

**Simulador (2026-08-06):** se había limpiado por accidente el directorio MMKV completo, lo que borró la plantilla/programa de demo original. La nota de arriba ya lo deja resuelto — el programa de Ana quedó reasignado el 2026-08-08.

**Dispositivo físico (2026-08-07):** el iPhone de Ernesto (iPhone 16 Pro Max) ya tiene un build al día, **con el Paso 17 incluido** (`react-native-svg`/`expo-linear-gradient`/`react-native-gifted-charts` ya compilados). Gotchas para la próxima vez:
- `xcrun xctrace list devices` puede mostrar el iPhone como **"Offline" aunque esté conectado y pareado**. Usar `xcrun devicectl list devices` para el estado real.
- A `expo run:ios --device` hay que pasarle el UDID en formato `xctrace` (`00008140-...`), **no** el identifier de `devicectl`.
- Si falla con `Cannot launch ... because the device is locked`, **el build y el install sí completaron** — solo hay que desbloquear el teléfono y relanzar con `xcrun devicectl device process launch --device <UDID> com.eloeza0483.gymapp`. No hace falta recompilar.
- **`expo run:ios --device` se puede quedar colgado en "Connecting to: <nombre>" incluso con el build ya en verde** (visto el 2026-08-07: compiló limpio en ~10 min, "Build Succeeded, 0 errors", y luego se quedó ~50 min sin avanzar en el paso de instalar, con 0% de CPU real — no era una compilación lenta, era el handshake de red con el dispositivo el que no avanzaba). **No hace falta matar y repetir todo el comando** — el `.app` ya compilado sigue en `~/Library/Developer/Xcode/DerivedData/gymapp-*/Build/Products/Debug-iphoneos/gymapp.app`; instalarlo y lanzarlo directo es cuestión de segundos:
  ```bash
  xcrun devicectl device install app --device <identifier-de-devicectl> <ruta-al-.app>
  xcrun devicectl device process launch --device <identifier-de-devicectl> com.eloeza0483.gymapp
  ```
  (`<identifier-de-devicectl>` es el UUID largo de `xcrun devicectl list devices`, no el UDID corto de `xctrace` que pide `expo run:ios`.) Si vuelve a colgarse ahí, revisar antes si el teléfono cambió de red/WiFi respecto al Mac (`transportType: localNetwork` en `xcrun devicectl device info details --device <id>` debe decir `tunnelState: connected`).

Los gotchas de build (prebuild, Pods/LANG, Expo Go) están en `CLAUDE.md`.
