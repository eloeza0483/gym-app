# Historial de decisiones — gym-app

> **Para qué sirve este archivo:** guarda el *por qué* detrás de lo ya construido — decisiones de producto, recortes de alcance explícitos y bugs que costaron encontrar. Nada de esto se deduce leyendo el código.
>
> **Cuándo leerlo:** antes de modificar un módulo que ya existe. Busca su sección en el índice de abajo, no leas el archivo entero.
>
> **Dónde va lo nuevo:** el estado actual y el próximo paso viven en `PROGRESS.md`. Este archivo solo crece hacia atrás.

---

## 🔎 Índice por módulo

Si vas a tocar… | Lee estas secciones
---|---
`(student)/(tabs)/progress.tsx`, `(student)/progress/exercise/[id].tsx`, `utils/progressAggregation.ts` | [Progreso del Alumno (Paso 17)](#progreso-del-alumno-paso-17) — por qué los PRs se derivan y no se persisten, y el gotcha de `RNSVGCircle`
`(coach)/(tabs)/dashboard.tsx`, `utils/coachDashboard.ts` | [Dashboard del Coach (Paso 18)](#dashboard-del-coach-paso-18) — por qué "necesita atención" excluye pausados y usa ventana rolling de 7 días
`(coach)/(tabs)/settings.tsx`, `utils/professionalProfile.ts` | [Ajustes del Coach (Paso 19)](#ajustes-del-coach-paso-19) — por qué `brand_color`/`logo_url` siguen sin UI
`(coach)/progression/*`, `utils/progression.ts` | [Auto-Progresión (Paso 20)](#auto-progresión-paso-20) — **el modelo de dos anclas y por qué el escalón se consume al TERMINAR la sesión**
`src/theme/ThemeContext.tsx`, `themePresets.ts`, `tailwind.config.js` (escala `brand`) | [Color de Acento Personal (Paso 21)](#color-de-acento-personal-paso-21) — **por qué `className` no se tocó y el bug de `flex-1` en `PressableScale`**
`(student)/(tabs)/home.tsx` (heatmap/saludo) | [Color de Acento Personal (Paso 21)](#color-de-acento-personal-paso-21)
`src/widgets/*`, `utils/liveActivity.ts`, `hooks/useWorkoutLiveActivity.ts`, `(student)/_layout.tsx` (recuperación de huérfanas) | [Live Activity (Paso 22)](#live-activity-de-la-sesión-paso-22) — **por qué no se escribe Swift, los 3 gotchas que costaron una tarde, y por qué el hook nunca hace `end()` solo**
`components/ui/SwipeableRow.tsx`, `SkeletonCard.tsx` | [Patrones móviles (Paso 16)](#patrones-móviles-paso-16)
`(coach)/templates/exercise-picker.tsx`, `programs/template-picker.tsx` | [Patrones móviles (Paso 16)](#patrones-móviles-paso-16) — el borrador MMKV que los sincroniza con su pantalla padre
`(student)/workout/active.tsx` | [Workout Mode](#workout-mode-studentworkoutactivetsx) — **la más importante, hay 5 decisiones de producto que revertirías sin querer**, [Auto-Progresión (Paso 20)](#auto-progresión-paso-20)
`utils/workoutSession.ts` | [Auto-Progresión (Paso 20)](#auto-progresión-paso-20) — los dos enganches del motor en el ciclo de vida de la sesión
`(student)/(tabs)/home.tsx` | [Home del Alumno](#home-del-alumno), [Workout Mode](#workout-mode-studentworkoutactivetsx)
`(student)/(tabs)/profile.tsx` | [Perfil del Alumno](#perfil-del-alumno)
`(student)/exercises/*` | [Biblioteca de Ejercicios](#biblioteca-de-ejercicios-alumno)
`components/ui/ResumeWorkoutBubble.tsx` | [Burbuja de reanudar](#burbuja-continuar-entrenamiento)
`(coach)/(tabs)/students.tsx` | [Gestión de Alumnos](#gestión-de-alumnos-coach)
`(coach)/programs/assign.tsx` | [Asignación de Programa](#asignación-de-programa-coach)
`(coach)/templates/create.tsx` | [Módulo de Plantillas](#módulo-de-plantillas-coach), [Tests](#tests-unitarios)
Colores, fuentes, `src/theme/*` | [Sistema de diseño](#sistema-de-diseño-paso-14)
`components/ui/*` (los primitivos) | [Primitivos de UI](#primitivos-de-ui-144) — **cada default salió de contar cuál se repetía más; cambiarlo cambia la app entera**
Esquema de datos / API | [Diseño de datos y backend](#diseño-de-datos-y-backend-especificación)

---

## Workout Mode (`(student)/workout/active.tsx`)

La pantalla con más iteración del proyecto: Pasos 6 → 7 → 8 → 10 → 11.

### ⚠️ Decisiones de producto — no revertir sin preguntar

- **No se puede agregar un ejercicio a mitad de entrenamiento** (2026-08-04). El alumno no debe desviarse de la rutina del coach. Solo se pueden agregar *más series* del ejercicio ya planeado. La función existió en el Paso 7 y se quitó a propósito en el Paso 8.
- **No hay flecha de "avanzar" manual libre** (2026-08-05). El avance normal es siempre automático al completar una serie. Sí existe `handleNext`, pero limitado a `maxNavigableIndex` (la primera serie sin completar) para que no se pueda saltar el plan del coach.
- **Solo se pueden borrar series marcadas `is_extra`** — las agregadas en caliente vía "+ Serie". Las series que vienen de la plantilla del coach no se borran. El ícono de basura solo aparece si `currentSet.is_extra`.
- **Recortes de alcance vigentes** (declarados en el Paso 6, nunca revertidos): sin detección de PRs, sin agrupación visual de superseries, sin motor de sync, sin entrenamiento libre.

### Bugs resueltos que es fácil reintroducir

- **Puntero de serie por `id`, nunca por índice numérico.** Se usa `currentStepId` (string). Los índices se rompen al borrar/agregar series.
- **Destino del descanso capturado, no recalculado.** El auto-advance (delay de 260 ms) mueve el puntero *detrás* del modal de descanso. Si el texto "Siguiente" se recalcula en cada render, queda una serie adelantado. Fix: se captura `restContext` al iniciar el descanso.
- **`DEFAULT_REST_SECONDS` necesita fallback en ambos caminos.** El auto-descanso al completar serie no lo tenía (solo el botón manual): si el coach no configuraba `rest_seconds`, nunca saltaba descanso.
- **Delay de 260 ms antes del auto-advance es intencional.** Sin él, React agrupa el "pop" del botón y el cambio de tarjeta en el mismo commit y la animación no se ve.
- **Plantillas legacy sin `id` en el ejercicio** causaban `key` duplicada en React → fallback `key={ex.id || \`${idx}-${ex.exercise_id}\`}`.
- **`safeHaptic` envuelve todo `expo-haptics`.** El bridge nativo falla esporádicamente justo tras un reload (condición de carrera, no determinista) y antes tronaba con pantalla roja. El feedback táctil es decorativo, así que la promesa se atrapa en silencio.
- **Teclado:** la tarjeta es `ScrollView` interno con `keyboardShouldPersistTaps="handled"` + barra "Listo" propia vía `InputAccessoryView`. Antes era `flex-1` + `overflow-hidden` y el botón de completar quedaba fuera del área tocable. El pie se esconde con el teclado abierto para devolverle espacio a la tarjeta.
- **`SafeAreaView` necesita `edges: "bottom"` aquí** o el pie choca con la barra de gestos de iOS.

### Rediseños que ya se intentaron (no repetir)

- **"Historial" de la tarjeta**, tres versiones: lista vertical (crecía sin límite) → chips horizontales de ancho variable (se veía como "confeti") → **tira única con divisores finos** (`historyStrip`), que reparte a lo ancho completo con ≤5 series (`HISTORY_STRIP_FILL_MAX_ITEMS`) y entra en scroll compacto con más.
- **Series completadas**: la primera versión indexaba por posición original y dejaba huecos si el alumno completaba fuera de orden. La versión final solo muestra completadas, en el orden en que se completan.
- **Descanso**: pasó de banner chico a `Modal` de pantalla completa (reloj mm:ss, "Saltar Descanso", auto-cierre con haptic al llegar a 0).
- **Acciones**: "Descartar Entrenamiento" salió del pie (competía con "Terminar") y es un ícono discreto en el header. El botón manual "Descanso" se quitó por redundante.

### Migración a primitivos (Paso 15, 2026-08-07) — parcial, a propósito

Solo header, botones y tarjetas. La lógica de animación (entradas/salidas de la tarjeta de serie, el círculo de completar, la tira de historial) **no se tocó**.

- Contenedor raíz y el modal de descanso a pantalla completa → `Screen`. La tarjeta grande de la serie actual → `Card` (`padding="none"`, el caso exacto para el que existe esa variante: tarjetas que manejan su propio scroll interno). La tarjeta del modal de override de descanso → `Card` (`padding="lg"`).
- Las dos miniaturas de ejercicio (la del siguiente ejercicio en la pastilla, y la grande de la tarjeta actual) pasaron a `ExerciseThumb` — eran las **últimas 2 de las 4 copias** que menciona el primitivo, las otras 2 ya se habían migrado en `exercises/[id].tsx`.
- Los presets de descanso (30/60/90/120s) pasaron a `Chip` (tenía el estado `selected` ya resuelto).
- "Terminar Entrenamiento" y "Saltar Descanso" pasaron a `Button` (`primary`/`secondary`, `size="md"`). El resto de `TouchableOpacity` pasaron a `PressableScale` para heredar el "juice" táctil del resto de la app.
- **Se dejaron fuera a propósito, mismo criterio que "Añadir Serie" en `templates/create.tsx`:** el círculo de completar serie (es un `Animated.View` con `interpolateColor` propio — envolverlo en `PressableScale` duplicaría la animación de escala) y el botón "Listo" del `InputAccessoryView` (usa `StyleSheet`, no `className`, por vivir fuera del árbol normal de la pantalla).
- El botón "+ Serie" y el ícono de borrar serie también se dejaron con estilo custom en vez de `Button` — no son texto+ícono en ninguna de las dos geometrías canónicas, mismo argumento que ya está documentado para "Añadir Serie" del Coach.

### Otros detalles

- Stats en vivo (duración/volumen/series) y columna "Anterior" por serie (última sesión completada con ese ejercicio) — Paso 7.
- Descanso configurable con chips 30/60/90/120s por sesión, con override manual.
- Badge de color de `set_type` junto a "Serie X de Y" y punto de color en el historial — solo para tipos distintos de "normal".
- La foto del ejercicio hoy no tiene media real en el catálogo: **el placeholder es el caso normal**, no un bug.
- "Descartar Entrenamiento" borra la sesión de MMKV y **no** avanza `current_position`.

---

## Burbuja "Continuar Entrenamiento"

Paso 12 (2026-08-05). `src/components/ui/ResumeWorkoutBubble.tsx`.

- **Decisión de producto (validada por el usuario): la pestaña "Entrenar" se eliminó por completo.** `active-workout.tsx` solo existía para mostrar este mismo mensaje a pantalla completa y quedó redundante con la burbuja. El archivo se borró y el trigger salió de `(tabs)/_layout.tsx`. El alumno navega solo entre Inicio y Progreso.
- Vive en `(student)/_layout.tsx`, fuera de cualquier screen, así que **no puede usar `useFocusEffect`** — re-consulta `findIncompleteSession` vía `usePathname()`.
- Se oculta dentro de `workout/active` por path-gating.

---

## Home del Alumno

Paso 1.6 (2026-08-02).

- Resuelve el programa activo y la siguiente rutina de la cola. **La cola es circular**: normalizar con módulo al *leer* (`current_position % total`), nunca guardar un valor fuera de rango.
- `CURRENT_STUDENT_ID` está hardcodeado en `src/constants/students.ts` (placeholder hasta que exista auth real, igual que `coach-1`).
- Lee el nombre desde `getStudentProfile()`, **no** desde `STUDENTS_ROSTER` directo, para que el saludo refleje ediciones hechas en Perfil.
- En este paso se hizo el rebrand `emerald`→cian `#27C8F5` y `neutral`→`ink`, aplicado a **todas** las pantallas existentes.

---

## Perfil del Alumno

Paso 13 (2026-08-06). `(student)/(tabs)/profile.tsx`.

- Foto vía `expo-image-picker` (config plugin con `photosPermission` en `app.json`) + `expo-image` para mostrarla.
- Persistencia en `src/utils/studentProfile.ts`, MMKV bajo `"student_profiles"`, con el mismo patrón de seed-desde-constante-en-primer-uso que `ensureRelationsSeeded` en `students.tsx` del Coach.
- Nombre editable con "Guardar" habilitado solo si hay cambios (`isDirty`) y feedback "¡Guardado!" 1.5 s — mismo patrón que "¡Copiado!" en `students.tsx`.
- El botón de cerrar sesión **se movió aquí** desde el header de `home.tsx`.

---

## Biblioteca de Ejercicios (Alumno)

Paso 2 (2026-08-06). `(student)/exercises/library.tsx` + `[id].tsx`.

- Dos pantallas pusheadas, **sin** pestaña propia. Entrada desde el botón de lupa en el header de `home.tsx`.
- Solo lectura sobre `EXERCISES_CATALOG`. Adaptado del modal de `templates/create.tsx` del Coach, quitándole la lógica de "agregar a plantilla". Sin cambios de datos/MMKV.

---

## Gestión de Alumnos (Coach)

Paso 1 (2026-08-06). `(coach)/(tabs)/students.tsx`.

- `StudentRelation` tiene `payment_method: "digital"|"cash"` **ortogonal** a `status`. Persistido en MMKV bajo `"student_relations"`, seed idempotente en `useFocusEffect` desde `DEFAULT_STUDENT_RELATIONS`. `ProfessionalProfile` (con `invite_code`) igual, bajo `"professional_profile"`.
- Pausar **preserva** el `payment_method` para que reactivar lo restaure (`getStatusAction`).
- **Fuera de alcance por decisión explícita del usuario:** cambiar el `payment_method` de un alumno existente no es editable desde la UI — se fija en el seed.
- El `Switch` de Auto-Progresión **solo guarda la preferencia en MMKV; no dispara ninguna lógica todavía.**
- Código de invitación con copiar vía `expo-clipboard`.

**Migrada a primitivos en el Paso 15 (2026-08-07).** `getStatusPillClasses` y `getStatusActionConfig` (los dos helpers de estilo, no la lógica) se borraron: sus tres estados mapean 1:1 a las variantes canónicas de `Pill` (`danger`/`brand`/`warning`) y `Button` (`primary`/`destructive`/`secondary`) — quedaron como `getStatusPill`/`getStatusAction`, que devuelven solo `{ variant, label }`.

**Paso 16 (2026-08-07):** el botón de pausar/reactivar **se quitó de la tarjeta** — la acción se revela con swipe (`SwipeableRow`). `getStatusAction` devuelve `tone` (`SwipeableRowTone`) en vez de `variant` de `Button`. Detalle en [Patrones móviles (Paso 16)](#patrones-móviles-paso-16).

---

## Asignación de Programa (Coach)

Paso 1.5 (2026-08-02). `(coach)/programs/assign.tsx`.

- El Coach arma una cola de plantillas (`StudentProgram` + `ProgramDay[]`), **repetibles** y reordenables — un programa real alterna las mismas rutinas (Push, Pull, Legs, Push…).
- `students.tsx` muestra "Día N de M".
- `professional_id: "coach-1"` sigue hardcodeado (placeholder hasta que exista auth real).

**Migrada a primitivos en el Paso 15 (2026-08-07).** El bloque chevron-arriba/abajo/basura de la cola salió a `ReorderControls` (ver [Primitivos de UI](#primitivos-de-ui-144)), compartido con `templates/create.tsx`.

**Paso 16 (2026-08-07):** el selector de plantillas pasó de `Modal` a la ruta `programs/template-picker.tsx` (`formSheet`), sincronizada por un borrador en MMKV (`program_draft_queue`). La cola además ganó swipe-to-remove (`SwipeableRow`), que **coexiste** con `ReorderControls` en vez de reemplazarlo. Detalle en [Patrones móviles (Paso 16)](#patrones-móviles-paso-16).

**Fix (2026-08-08): "Cambiar Programa" no mostraba el programa que el alumno ya tenía.** Reportado por Ernesto: un alumno con programa activo, al tocar "Cambiar Programa", entraba a `assign.tsx` con la cola vacía en vez de la cola real. Causa: el lazy initializer de `queue` (línea ~51) nunca leía `student_programs`/`program_days` — solo limpiaba el borrador `program_draft_queue` a `[]`. La única lectura de `student_programs` en todo el archivo era dentro de `handleSave`, para desactivar programas viejos al guardar uno nuevo; no existía ninguna carga al *abrir* la pantalla. Afectaba tanto alta inicial (correcto, no hay nada que cargar) como "cambiar programa" (incorrecto, sí había algo que cargar y no se cargaba).

Fix: el lazy initializer ahora busca `student_programs.find(p => p.student_id === studentId && p.is_active)`; si existe, lee `program_days` filtrado por `program_id` y ordenado por `day_position`, mapea cada día a `QueueItem` resolviendo el nombre/conteo de ejercicios contra `routine_templates` (mismo patrón que `template-picker.tsx`), y siembra tanto el estado `queue` como `programName` con eso — además de escribir el mismo array al borrador `DRAFT_KEY`, en vez de `[]`. No toca `handleSave` (sigue creando un `StudentProgram` nuevo y desactivando el anterior, nunca edita in-place) ni el flujo del sheet — la relectura en `useFocusEffect` sigue intacta. Si el `template_id` de un día apunta a una plantilla borrada, cae en el mismo tratamiento que ya usa `home.tsx` (`"Plantilla eliminada"`, 0 ejercicios) en vez de tronar.

Verificado en simulador: Ana Morales (programa activo "Pecho Fuerza", 1 ejercicio) → "Cambiar Programa" ahora abre con "Programa de Ana Morales" precargado y "Cola de Rutinas (1)" mostrando "Día 1 — Pecho Fuerza — 1 ejercicio", en vez de "Cola vacía". Cancelar no la modificó (su `current_position` siguió en "Día 3 de 1").

**Complemento (mismo día): botón "Vaciar" para reemplazar un programa largo de un tiro.** Con la precarga ya en su lugar, "cambiar programa" para un alumno con 7 días en su cola significaba quitar 7 veces (swipe o `ReorderControls`) antes de armar el nuevo. `handleClearQueue` — `Alert.alert` de confirmación (mismo patrón destructivo que `handleDeleteTemplate` en `templates/index.tsx`) → `setQueue([])` — junto a "Cola de Rutinas (N)", solo visible con `queue.length > 0`. No toca `DRAFT_KEY`; el `useFocusEffect` no se dispara por un cambio de estado local, así que no hay riesgo de que limpiar la cola en pantalla reescriba el borrador con algo que el sheet de plantillas no espera.

**Aclaración de producto que salió de esta conversación — el cambio de programa YA es inmediato, no hay "efectivo a partir de..."** El coach preguntó qué pasaba si el alumno tenía días pendientes en su programa actual al guardar uno nuevo. Respuesta: `handleSave` (línea ~154) siempre crea el programa nuevo con `current_position: 1` y desactiva el anterior — el alumno ve el programa nuevo desde el día 1 la próxima vez que abre su Home, sin importar en qué día iba. Esto **no es nuevo**, es el comportamiento desde el Paso 1.5; "Vaciar"/la precarga no lo cambian, solo afectan el borrador en pantalla antes de guardar. Decisión: no hace falta un mecanismo de "cambio programado a futuro" (hubiera requerido un campo nuevo en `StudentProgram`, fuera de alcance) — lo que sí hacía falta era que el coach *viera* en qué día real está el alumno mientras edita, para tomar la decisión con contexto.

**Indicador de "dónde va el alumno ahora"** — `currentDayId`, un tercer `useState` con lazy initializer (mismo patrón que `queue`/`programName`), calculado una sola vez al montar con la **misma fórmula circular que `home.tsx`** (`(((current_position - 1) % total) + total) % total`) sobre los días del programa activo *original* (antes de cualquier edición). Se compara contra `item.key` en cada fila — como `key` es el `ProgramDay.id` real para los días precargados, el indicador sigue al día correcto aunque el coach reordene la cola, y simplemente desaparece si lo borra. No se recalcula tras el montaje a propósito: es una foto de "dónde iba el alumno cuando abriste esta pantalla", no un estado en vivo.

**Iteración de diseño: `Pill` con texto → ícono de pin.** Primera versión: `Pill variant="brand" label="Va aquí ahora"` junto al conteo de ejercicios — Ernesto lo vio en simulador y no le gustó ("ni el badge ni el mensaje"), pidió algo más sutil, en verde si se podía. **No hay verde en el sistema de diseño** — el rebrand del Paso 1.6 (`emerald`→cian) lo eliminó por completo, no queda alias `success` ni escala `green-*` en `tokens.ts`/`tailwind.config.js`. Se usó cian de marca (`colors.brand`), que ya cumple ese rol de "resaltado" en toda la app, sobre un ícono `SymbolView name="mappin.circle.fill"` de 13pt sin texto, inline antes del nombre de la plantilla — solo se renderiza en el día que coincide con `currentDayId`. Si se quiere verde real en el futuro, hay que agregarlo a ambos archivos primero (cambio de sistema de diseño, no de esta pantalla).

**Se descartó marcar la `Card` completa con un borde de color** (`className="border-brand-500/60"` para pisar el `border-ink-800` del variant `solid`) — mismo problema de orden-de-cascada de NativeWind que ya documenta el primitivo `Card` en [Primitivos de UI](#primitivos-de-ui-144) (pisar `p-5` con `p-8` no es confiable; un borde cae en el mismo caso).

---

## Módulo de Plantillas (Coach)

Paso 3 del bloque inicial. `(coach)/templates/create.tsx`.

- Series granulares (Normal / Calentamiento / Drop / Al Fallo), reorden, superseries, buscador en modal nativo, iconos `expo-symbols`.

**Migrada a primitivos en el Paso 15 (2026-08-07).**
- Los chips de categoría y el bloque chevron-arriba/abajo/basura salieron a `Chip` y `ReorderControls` (ver [Primitivos de UI](#primitivos-de-ui-144)) — ambos estaban duplicados palabra por palabra con `exercises/library.tsx` y `programs/assign.tsx` respectivamente.
- **Recorte de alcance:** el catálogo de ejercicios del modal ya no distingue "ya agregado" por fondo de tarjeta (antes `bg-ink-900/40` + `border-ink-800/60`) — pisar el fondo/borde propios de `Card` por `className` cae en el mismo problema de orden-de-cascada de NativeWind que documenta `PressableScale`. El indicador queda solo en el ícono (check vs. "+").
- El botón "Añadir Serie" y el "Listo" en pastilla de los modales de buscador (acá y en `programs/assign.tsx`) se dejaron **fuera** de `Button` a propósito — ninguna de sus 4 variantes reproduce esa combinación de color/forma sin cambiar el diseño original (mismo criterio que el logout de `profile.tsx`).

**Paso 16 (2026-08-07):** el buscador de ejercicios pasó de `Modal` a la ruta `templates/exercise-picker.tsx` (`formSheet`), sincronizada por un borrador en MMKV (`template_draft_exercises`) — ver [Patrones móviles (Paso 16)](#patrones-móviles-paso-16) para el porqué de ese canal. El "Listo" en pastilla y el ícono de check/"+" del modal se movieron tal cual a la nueva ruta, sin cambios visuales.

---

## Tests unitarios

Paso 4 (2026-08-06). 33 tests, Jest + `jest-expo`.

- **Patrón establecido:** la lógica se extrae a funciones puras en `src/utils/` y se prueba sin renderizar componentes. `templateBuilder.ts` (19 tests) salió de `templates/create.tsx`; el componente ahora solo delega con `setSelectedExercises((prev) => templateBuilder.xxx(prev, ...))`.
- `workoutSession.test.ts` (14 tests) mockea `localStore` con un `Map` en memoria en vez de MMKV real. Cubre el caso legacy de plantillas sin `sets[]`.
- Requirió `@types/jest` + `"types": ["jest"]` en `tsconfig.json`.

---

## Navegación

Paso 3 (2026-08-02). Ambas barras migradas a `expo-router/unstable-native-tabs`. El azul de marca se fija **explícitamente** en las dos — antes heredaba el azul de sistema de iOS.

---

## Sistema de diseño (Paso 14)

2026-08-07. Detalle vivo en `PROGRESS.md` mientras el paso siga en curso. Resumen de lo cerrado:

- **`src/theme/tokens.ts`** es la fuente única de los ~60 hex que NativeWind no puede estilar. Antes estaban hardcodeados en ~10 archivos, y `constants/theme.ts` mantenía un **segundo sistema de color paralelo** con los mismos valores duplicados.
- **12 archivos muertos del template de `create-expo-app`** borrados (`hint-row`, `collapsible`, `app-tabs`, `themed-text/view`, `use-theme`…). Eran un ciclo cerrado de imports sin ningún consumidor real.
- **Inter embebida**, con un plugin de Tailwind que redefine las utilidades `font-*` porque los TTF estáticos de Inter **no comparten familia interna** (`600` es `Inter SemiBold`, `900` es `Inter Black`) — sin eso, `font-black` cae a Bold en silencio. Escala cerrada en 4 pesos por decisión de producto.
- `space-x-*`/`space-y-*` **no hacen nada en NativeWind v4** — usar `gap-*`.

### Primitivos de UI (14.4)

13 componentes en `src/components/ui/`, más `src/utils/haptics.ts`. Decisiones que no se deducen del código:

- **Cada primitivo se extrajo eligiendo una variante canónica de las que ya existían, no inventando una nueva.** Si un valor te parece arbitrario (`p-5` en `Card`, `py-4 rounded-2xl` en `Button md`), es el que más se repetía en las pantallas. Cambiarlo cambia la app entera.
- **`Button` colapsó las 3 geometrías a 2.** `py-3.5 rounded-2xl` (la intermedia) se fusionó en `md`. Se conserva el glow `shadow-lg shadow-brand-500/20` del CTA original.
- **`Card` bajó de 4 radios y 6 paddings a 3 y 4.** `padding="none"` existe solo para tarjetas que manejan su propio scroll interno.
- **`className` en un primitivo es para layout externo, no para repintarlo.** NativeWind resuelve conflictos por orden en la hoja de estilos, no por orden en el atributo: pisar `p-5` con `p-8` da un resultado que no controlas. Si falta una variante, se agrega al primitivo.
- **⚠️ `PressableScale` es `Pressable` por fuera y `Animated.View` por dentro, y esa estructura es obligatoria.** La primera versión usaba `Animated.createAnimatedComponent(Pressable)` registrado con `cssInterop`, y **NativeWind descartaba el `className` en silencio**: en el simulador los botones y tarjetas salieron sin fondo, sin borde y sin `flex-row`, sin un solo error en consola. NativeWind 4.2.6 es anterior a Reanimated 4.5 y no reconoce lo que devuelve su `createAnimatedComponent`; `Animated.View` sí está soportado. Si alguien "simplifica" esto a un solo componente animado, se rompe otra vez y de la misma forma silenciosa.
- **Consecuencia de esa estructura: `flex-1` no funciona en el `className` de un `PressableScale`** — el `className` va en la vista interna. Usa `self-stretch` (que es lo que hace `Button` con `fullWidth`) o envuelve el componente.
- **El haptic de `PressableScale` va en `onPressIn`, no en `onPress`** — se siente inmediato y sobrevive a que el usuario arrastre el dedo fuera y cancele.
- **`Card` presiona al 0.98 y no al 0.96** de `PressableScale`: en un bloque ancho el encogimiento estándar se ve exagerado.
- **`Skeleton` es pulso de opacidad, no shimmer con gradiente.** Sobre negro puro un gradiente barriendo casi no se distingue, y evita meter `expo-linear-gradient`. Se dimensiona por props numéricas, no por `className`: su tamaño depende del contenido que reemplaza, no de la escala de Tailwind.
- **`ExerciseThumb` recibe `size` numérico y calcula el radio.** Las 4 copias previas duplicaban el tamaño en `className` **y** en `style` (`w-24 h-24` + `{ width: 96 }`), dos números a mantener sincronizados a mano.
- **`Screen` deja `bottom` fuera de `edges` por defecto.** Con tabs, la barra nativa ya ocupa esa zona y respetarla dos veces deja un hueco. `workout/active.tsx` sí necesita pasarlo explícito (ver su sección).
- **`safeHaptic` salió de `active.tsx` a `src/utils/haptics.ts`** junto a atajos por intención (`haptics.selection/light/medium/success/warning/error`), todos envueltos. El comentario sobre la condición de carrera no determinista del bridge nativo se movió con él.
- **`Chip` y `ReorderControls`, agregados en el Paso 15 (2026-08-07), no en el 14.4 original.** Se detectaron al migrar pantallas, no al inventariar de entrada — misma filosofía que el resto: se extrajo la variante que ya existía, no una nueva. `Chip` viene de `exercises/library.tsx` + `templates/create.tsx` (categorías); `ReorderControls` de `programs/assign.tsx` + `templates/create.tsx` (chevron-arriba/abajo/basura). Si aparece un tercer lugar con el mismo bloque, es candidato a primitivo — ese es el patrón para detectarlos.

---

## Patrones móviles (Paso 16)

2026-08-07. Primer paso que no migra pantallas existentes sino que agrega comportamiento nuevo.

### Bottom sheets vía `formSheet`

`templates/create.tsx` y `programs/assign.tsx` tenían cada uno un `<Modal presentationStyle="pageSheet">` inline (buscador de ejercicios y selector de plantillas). Pasaron a rutas propias del Stack de `(coach)` — `templates/exercise-picker.tsx` y `programs/template-picker.tsx` — registradas con `presentation: "formSheet"` + `sheetAllowedDetents: [0.5, 0.92]` en `(coach)/_layout.tsx`. Primer uso de `formSheet` en el repo: da drag-to-dismiss y snap points nativos que un `Modal` normal no tiene.

**El problema que resolver no era visual, era de estado.** El `Modal` inline compartía `selectedExercises`/`queue` con su pantalla por ser el mismo componente. Una ruta de Stack es un componente separado, y expo-router **no tiene un canal para devolver datos al hacer `router.back()`** (no hay callback por parámetro, ni promesa en `push`). La solución, consistente con el resto del repo (`localStore` como canal universal, patrón ya usado por `assign.tsx` para recargar `templates` en cada foco):

- Una key MMKV "borrador" por flujo (`template_draft_exercises`, `program_draft_queue`).
- La pantalla padre la **limpia a `[]` en un lazy initializer de `useState`** (no en un `useEffect` separado — evita depender del orden entre `useEffect` y `useFocusEffect` para no arrastrar restos de una sesión abandonada).
- Al abrir el sheet, la pantalla padre **escribe su estado actual completo** a la key antes de navegar.
- El sheet lee esa key para su estado inicial, y en cada tap escribe a MMKV **y** a su estado local en el mismo handler (mismo patrón que `persistRelations` en `students.tsx`).
- La pantalla padre relee la key en su `useFocusEffect` de siempre. Esto cubre gratis el cierre por gesto nativo (arrastrar el sheet hacia abajo), no solo el botón "Listo" — ambos disparan el mismo evento de foco.

Si algún día se necesita un tercer sheet con este mismo problema, es candidato a extraer el patrón a un hook (`useDraftMMKV(key)`), pero con dos usos no se justificaba todavía.

### Swipe-to-action — `SwipeableRow`

`src/components/ui/SwipeableRow.tsx`. Usa `import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable"` — **no** `import { Swipeable } from "react-native-gesture-handler"`, que es la versión clásica basada en `Animated` (no Reanimated) y no está pensada para este proyecto. `ReanimatedSwipeable` no está re-exportado en el índice del paquete, solo vía ese subpath.

Tres usos, cada uno con una decisión distinta de si el swipe reemplaza o coexiste con lo que ya había:

- **`templates/index.tsx` — borrar plantilla.** No existía ninguna forma de borrar una plantilla antes de este paso. `handleDeleteTemplate` filtra el array y reescribe `routine_templates`. Con `confirm` (Alert.alert) porque es destructivo y nuevo. **No se limpia** la referencia en `student_programs`/`program_days` si algún alumno tenía esa plantilla asignada — no hace falta, `home.tsx` ya trata `template` no encontrado como "sin rutina" (línea `if (!template) { setNextRoutine(null); ... }`), no hay estado inconsistente que arreglar.
- **`students.tsx` — pausar/reactivar.** **Reemplazó** el `Button` fijo que vivía en la tarjeta (`getStatusAction` pasó de devolver una `ButtonVariant` a un `SwipeableRowTone`: `primary→brand`, `destructive→danger`, `secondary→neutral`). Sin `confirm`, igual que el botón que reemplaza. Se sacó el botón para no duplicar la acción dos veces en la misma tarjeta — a diferencia de los otros dos casos, aquí sí había una superficie visible que quitar.
- **`programs/assign.tsx` — quitar rutina de la cola.** **Coexiste** con `ReorderControls` (que ya traía su propio ícono de basura) a propósito: `ReorderControls` es compartido con `templates/create.tsx` (lista de ejercicios de una plantilla), que está fuera del alcance de este paso — cambiarlo ahí habría sido un efecto secundario no pedido.

### Skeletons — `SkeletonCard`, sin `RefreshControl`

`src/components/ui/SkeletonCard.tsx` compone el primitivo `Skeleton` (del Paso 14.4, sin usar hasta este paso) en una tarjeta de 3 barras, repetible por `count`. Se agregó `isLoading` (arranca en `true`, se apaga al final de cada `useFocusEffect`, cubriendo también los `return` tempranos) en `home.tsx`, `students.tsx` y `templates/index.tsx` — reemplaza el parpadeo real de un frame entre el mount y la primera lectura de MMKV.

**`RefreshControl` se dejó fuera a propósito.** Las lecturas de MMKV son 100% síncronas (verificado: cero `async`/`await`/`Promise` en `localStore.ts`, `workoutSession.ts`, `studentProfile.ts`) y no hay backend ni sync entre dispositivos — no existe ningún dato que un "pull to refresh" pudiera traer que el `useFocusEffect` ya existente no traiga solo al volver a la pantalla. Agregarlo habría sido simular una acción sin nada real detrás. Se revisita si algún día existe ese escenario.

---

## Progreso del Alumno (Paso 17)

2026-08-07. Convierte el stub de `(student)/(tabs)/progress.tsx` en pantalla real: historial de sesiones, récords personales y evolución de carga por ejercicio (`(student)/progress/exercise/[id].tsx`, pantalla nueva empujada sobre el Stack).

**PRs derivados al leer, no persistidos — decisión explícita.** `PersonalRecord`/`PersonalRecordType` (`interfaces/workout.ts` §12) ya estaban modelados como log de eventos pensado para un futuro backend, pero **siguen sin usarse**: no existe MMKV key `personal_records`, y este paso no la crea. En su lugar, `src/utils/progressAggregation.ts` escanea `workout_sessions`/`session_exercises`/`session_sets` en cada lectura y deriva los PRs en memoria (`DerivedPersonalRecord`, tipo nuevo y puramente aditivo en `interfaces/workout.ts`). Ninguna función de escritura existente (`finishWorkoutSession`, etc.) se tocó. Si algún día se agrega backend/sync, `PersonalRecord` sigue siendo el esquema de destino — este paso no lo invalida, solo pospone construir el lado que escribe.

**Criterio de PR por `tracking_type`** (`getPersonalRecords`/`getPersonalRecordHistory` en `progressAggregation.ts`): `weight_reps` usa los 3 criterios completos del esquema (peso máximo, 1RM estimado vía fórmula de Epley `peso*(1+reps/30)`, volumen máximo de una sesión); los otros 3 tipos usan un único criterio `"best"` (duration → mayor `actual_duration_seconds`, distance → mayor `actual_distance_meters`, bodyweight_assisted → más `actual_reps`). **`bodyweight_assisted` ignora a propósito el nivel de `assist_weight`** al comparar — no se resolvió cómo comparar reps a distintos niveles de asistencia/lastre, así que un PR de reps se considera válido sin importar el nivel usado ese día. Revisitar si se vuelve un problema real de producto.

**Recorte de alcance explícito: sin pantalla de detalle de sesión.** El historial de sesiones en `progress.tsx` es una lista de solo lectura (`Card` con filas, sin `onPress`) — tocar una sesión no navega a ningún lado. Construir esa vista habría duplicado buena parte de `workout/active.tsx` en modo lectura, fuera del alcance de "agregación + visualización".

**Gráficas: `react-native-svg` + `expo-linear-gradient` + `react-native-gifted-charts`, dependencias nuevas.** Ninguna de las 3 existía en el repo. `react-native-gifted-charts` requiere un renderer de gradiente aunque no se use gradiente visible — se usó `expo-linear-gradient` (no `react-native-linear-gradient`, que pelea con el autolinking/prebuild de Expo). **Requiere rebuild nativo** (`npm run ios`) tras instalar, no solo recargar Metro — mismo gotcha ya documentado en `CLAUDE.md`.

**Gotcha nuevo descubierto en este paso — `RNSVGCircle` duplicado tras Fast Refresh.** Al agregar `react-native-svg` a un proceso de Metro que ya llevaba varias sesiones de hot-reload abiertas, apareció `Uncaught Error: Tried to register two views with the same name RNSVGCircle` (registro de vista nativa duplicado). No es un bug de código: es el registro de vistas nativas del proceso, que vive fuera del ciclo de recarga de JS — un Fast Refresh no lo limpia. **Solución: terminar y relanzar el binario por completo** (`xcrun simctl terminate <udid> com.eloeza0483.gymapp && xcrun simctl launch <udid> com.eloeza0483.gymapp`), no alcanza con recargar la app. Si esto vuelve a pasar al instalar cualquier dependencia con componente nativo mientras Metro ya estaba corriendo, es la misma causa.

---

## Dashboard del Coach (Paso 18)

2026-08-07. Reemplaza el stub del 👑 en `(coach)/(tabs)/dashboard.tsx` con un panel real: alumnos activos, quién entrenó esta semana, quién necesita atención, accesos rápidos. Toda la lógica vive en `src/utils/coachDashboard.ts` (funciones puras + 10 tests Jest, mismo patrón que `progressAggregation.ts` del Paso 17) — no se escribe ninguna key MMKV nueva, solo se lee `student_relations` y `workout_sessions` contra el roster fijo `STUDENTS_ROSTER`.

**"Necesita atención" excluye pausados a propósito.** Un alumno con `relation.status === "paused"` puede llevar meses sin entrenar sin que aparezca en la lista — está pausado justamente *porque* no está entrenando, así que marcarlo como "necesita atención" sería ruido, no señal. La lista es solo para alumnos activos que se están cayendo del radar.

**Umbral único de 7 días para dos cosas distintas.** `trainedThisWeek` ("entrenó esta semana", stat card) y el corte de "necesita atención" (`daysSinceLastSession >= 7`) usan la misma ventana rolling de 7 días desde `now`, no semana calendario/ISO (lunes-domingo). Se eligió así para no tener el corte artificial de "entrenó domingo, hoy es lunes → ya no cuenta" que produciría una semana ISO. Un alumno sin ninguna sesión completada (`daysSinceLastSession === null`) cuenta como que necesita atención — "nunca entrenó" es al menos tan urgente como "hace mucho que no entrena" — y ordena primero en la lista (`Infinity` en el sort).

**Verificado con datos reales del MMKV, no con fixtures.** Al abrir el simulador para revisar la pantalla, los 3 alumnos del roster estaban "Pausado (Vencido)" (efecto colateral de probar swipe-to-pause en sesiones anteriores) — el panel mostró correctamente `0 Alumnos Activos`, `0/0 Entrenaron Esta Semana` y el empty state "Todo al día" en vez de una lista vacía sin contexto. No se forzó un cambio de estado en la sesión de verificación para no perturbar más el estado ya documentado en las notas de entorno de abajo.

---

## Ajustes del Coach (Paso 19)

2026-08-07. Reemplaza el stub de `(coach)/(tabs)/settings.tsx` (🚪 suelto sobre `TouchableOpacity`) con `ProfessionalProfile` editable: rol profesional, bio, código de invitación de solo lectura y logout con el primitivo `Button variant="destructive"`.

**`brand_color`/`logo_url` quedan sin UI — recorte de alcance explícito, no olvido.** `ProfessionalProfile` (`interfaces/user.ts` §3) los modela para la marca blanca ligera, pero **ningún consumidor los lee todavía**: el lado `(student)` no tiene ningún lugar que pinte un color de acento o un logo del coach. Construir un color picker + un `ImagePicker` de logo ahora habría sido UI sin efecto visible en la app, puro trabajo especulativo — mismo criterio que llevó a derivar los PRs sin persistirlos en el Paso 17 (esquema listo, UI pospuesta hasta que exista quien lo consuma). Si se retoma, el patrón de foto de `(student)/(tabs)/profile.tsx` (`ImagePicker.launchImageLibraryAsync` + `uri` guardado tal cual, sin subir a ningún storage — no hay backend) es el que hay que replicar para `logo_url`.

**Refactor pequeño incluido: `getProfessionalProfile()`/`updateProfessionalProfile()` en `utils/professionalProfile.ts`, mismo patrón que `studentProfile.ts`.** Antes de este paso, `(coach)/(tabs)/students.tsx` sembraba `DEFAULT_PROFESSIONAL_PROFILE` en MMKV inline (solo para leer `invite_code` en su banner). Como Ajustes necesitaba exactamente esa misma lectura-con-seed para poder además escribir, se centralizó en el util y `students.tsx` se actualizó para consumirlo — evita dos escritores independientes de la misma key `professional_profile` con lógica de seed potencialmente divergente. El banner de código de invitación en `students.tsx` **no se quitó**; ahora hay dos lugares para verlo (banner de alumnos + tarjeta de solo lectura en Ajustes), intencional, no duplicación accidental.

**`role_id` se guarda al tocar, no con botón "Guardar" — asimetría intencional con la bio.** El toggle Entrenador/Nutriólogo llama `updateProfessionalProfile` directo en `onPress`, sin estado "dirty" ni confirmación: es una selección binaria de dos opciones visibles, no hay nada que "deshacer antes de guardar" que amerite el paso extra. La bio sí usa el patrón dirty-check + botón (idéntico a `(student)/(tabs)/profile.tsx`) porque es texto libre donde un guardado accidental a cada tecla sería ruido de escritura en MMKV.

---

## Auto-Progresión (Paso 20)

2026-08-08. Convierte `StudentRelation.auto_progression` —que desde el Paso 1 **solo guardaba la preferencia**— en un motor real. El coach define, por (alumno, rutina, ejercicio), cuánto y cada cuánto sube el peso, con un tope que le avisa cuando se alcanza. Motor puro en `src/utils/progression.ts` (37 tests), reglas en la key MMKV nueva `progression_rules`.

### El hallazgo que definió el alcance

**No existía ningún campo de peso objetivo en todo el modelo.** `TemplateSet` tiene reps/RPE/duración/distancia pero no peso, y `SessionSet` tenía `planned_reps`/`planned_rpe` y tampoco. El input de peso de Workout Mode arrancaba vacío siempre: el alumno tecleaba la carga de cero cada sesión y nada le decía cuánto poner. Sin `planned_weight` (agregado a `SessionSet` §11, puramente aditivo) el motor calcularía un número sin ningún lugar donde aterrizar.

### Modelo de dos anclas — la decisión central

Las dos mitades de la regla se calculan contra referencias distintas, y **mezclarlas rompe la función**:

- **El incremento parte del último peso REAL** que el alumno levantó en ese ejercicio (`getExerciseSessionEntries`, última entrada). Se eligió sobre una escalera fija desde un ancla porque **si el alumno es irregular, el objetivo lo sigue en vez de despegarse de la realidad** — mide su progresión, no un plan teórico.
- **El tope se ancla a `anchor_weight`**, capturado UNA vez al crear la regla (prellenado con el PR `max_weight` vía `suggestAnchorWeight`, editable). Es un número fijo que el coach ve desde el día 1 — el caso original: PR 100 kg + límite 20% = tope 120 kg. Si el tope también flotara con lo que hace el alumno, dejaría de ser un acuerdo y no habría nada que alertar.

Editar una regla existente **no reinicia `last_increment_at`**: el alumno no pierde el avance de la semana en curso porque el coach corrigió un número.

### `last_increment_at` se consume al TERMINAR, no al crear la sesión

`createWorkoutSession` solo *lee* las reglas para escribir `planned_weight`; quien mueve el reloj es `finishWorkoutSession` vía `bumpProgressionAfterSession`. **Ese orden es lo que hace innecesaria cualquier lógica de rollback**: descartar un entrenamiento a medias no quema la subida de la semana, y `discardWorkoutSession` no tuvo que tocarse.

El predicado se evalúa contra `session.started_at`, **no contra "ahora"**: ese es el instante en que se calcularon los objetivos que el alumno acaba de entrenar. Si no tocaba subir cuando empezó, terminar no debe consumir el escalón. De ahí sale gratis el "máximo un incremento por sesión" que se decidió como producto: dos sesiones en la misma semana no suben dos veces.

### Otras decisiones que no se deducen del código

- **Redondeo a 2.5 kg (`PLATE_STEP_KG`)** — el salto mínimo real de una barra olímpica. Sin él, un incremento del 10% sobre 62.5 pide 68.75 kg, un número que no existe en ningún gimnasio.
- **El objetivo se calcula por SERIE**, emparejando por `set_number` contra la sesión anterior, para preservar la forma que diseñó el coach: 60/65/55 progresa a 62.5/67.5/57.5, no a tres series planas. Una serie que la vez pasada no existía parte del peso más pesado registrado.
- **"Mantener" también es una instrucción.** Cuando todavía no toca subir, el objetivo es repetir el peso anterior, no ausencia de objetivo. Por eso una regla recién creada muestra "Próxima: 65 kg" y no un guión.
- **Solo `weight_reps`** (`supportsProgression`). Subir "2.5 kg" no significa nada en duración o distancia; `configure.tsx` muestra esos ejercicios sin `onPress` y con la leyenda "No aplica".
- **El calentamiento nunca recibe objetivo** ni cuenta como peso base — se hace con peso libre a criterio del alumno.
- **Las cadencias son ventanas rolling en días** (7/14/30), no semana/mes calendario — mismo criterio que ya usaba `coachDashboard.ts`, evita el corte artificial de lunes.
- **El master switch de la tarjeta del alumno manda sobre las reglas.** `applyProgressionTargets` y `getCappedProgressions` verifican `relation.auto_progression` primero: apagarlo deja las reglas guardadas pero inertes, sin borrarlas.
- **La sección "Progresiones al Límite" del panel se oculta cuando está vacía**, a diferencia de "Necesitan Atención" (que sí tiene empty state). Ahí el vacío es una buena noticia que vale la pena decir; acá no le dice nada al coach.

### Ciclo de importaciones evitado

`workoutSession.ts` importa `progression.ts`, así que `progression.ts` **no puede importar `workoutSession.ts`**. Necesitaba "las series de la última sesión completada con este ejercicio", que es justo lo que `getPreviousPerformanceForExercise` hace ahí — en su lugar se **exportó `getExerciseSessionEntries` de `progressAggregation.ts`** (que ya era un módulo hoja y ya filtraba calentamiento + no completadas). Si alguien "simplifica" esto importando de `workoutSession.ts`, cierra el ciclo.

### El editor de reglas NO usa el borrador MMKV del Paso 16

`progression/rule-editor.tsx` es un `formSheet` como los dos pickers del Paso 16, pero **escribe directo a `progression_rules` al guardar**. El canal-borrador de aquel paso existe porque esos sheets editaban *una porción del estado de la pantalla padre*; una regla es una entidad independiente. El padre la relee en su `useFocusEffect` de siempre, lo que cubre igual el cierre por gesto nativo.

---

## Color de Acento Personal (Paso 21)

2026-08-08. Ernesto pidió que cada usuario pueda elegir el color de la app, "hasta el coach", **sin relación entre ambos** — no es la marca blanca (`brand_color`/`logo_url` de `ProfessionalProfile`, Paso 19, que sigue sin UI) sino una preferencia puramente personal, invisible para el otro rol.

### Por qué no hizo falta tocar ningún `className` existente

`brand-*` en `tailwind.config.js` pasó de hex fijos a `rgb(var(--color-brand-500, 39 200 245) / <alpha-value>)` — cada paso referencia una CSS var con el hex cian original como **fallback** (segundo argumento de `var()`). Eso significa dos cosas:

- Cualquier pantalla FUERA de un `AccentThemeProvider` (ver abajo) — hoy solo el login (`index.tsx`) — sigue viendo cian sin que nadie tenga que declarar esas vars ahí.
- Las ~130 clases `bg-brand-*`/`text-brand-*`/`border-brand-*` que ya existían en toda la app (chips, pills, botones, bordes) **resuelven solas** al color elegido. No se migró un solo `className` de pantalla.

`AccentThemeProvider` (`src/theme/ThemeContext.tsx`) envuelve `(student)/_layout.tsx` y `(coach)/_layout.tsx` **por separado**, cada uno con su propia preferencia — es lo que garantiza que no estén relacionados. Reescribe las vars `--color-brand-*` con `vars()` de NativeWind sobre un `View` que envuelve todo el subárbol; como es el mismo componente en ambos layouts, un primitivo compartido (`Button`, `SwipeableRow`...) toma el color del `AccentThemeProvider` más cercano en el árbol — el mismo `Button` se ve cian en Coach y morado en Alumno sin ninguna prop especial.

### Lo que SÍ hubo que migrar a mano: ~26 sitios con `colors.brand` como string literal

`tintColor` de `SymbolView`, `trackColor` de `Switch`, `interpolateColor` de Reanimated — todo lo que lee el color como JS, no como clase, no puede resolver una CSS var. Cada uno pasó a `useAccentTheme().brand`/`.onBrand` (17 archivos, primitivos y pantallas). Dos categorías se dejaron **fuera a propósito**, mismo criterio que ya usa el proyecto para lo que vive fuera del árbol de React:

- **`nativeTabs.ts`** (color de la barra de tabs nativa) y **`animated-icon.tsx`** (ícono del splash, se monta antes de que exista sesión) — la barra de tabs sigue cian fija. No hay provider que envuelva ese contexto.
- **`workout/active.tsx` → `keyboardAccessoryText`**, dentro de `StyleSheet.create` — mismo motivo ya documentado para el botón "Listo" del `InputAccessoryView`: vive fuera del árbol normal de la pantalla, no puede llamar hooks.

`ExerciseThumb.placeholderTint` pasó de default-param (`= colors.brand`, evaluado una vez, no reactivo) a resolverse dentro del cuerpo del componente — un default de parámetro no puede depender de un hook.

### Bug encontrado en el picker: `flex-1` en un `PressableScale`

El swatch de color no respondía al tap la primera vez. Causa: `<PressableScale className="flex-1 items-center justify-center">` — exactamente el gotcha que ya documenta [Primitivos de UI](#primitivos-de-ui-144): el `className` de `PressableScale` va a la `Animated.View` interna, no al `Pressable` exterior que realmente registra el toque. Sin una dimensión propia en el `Pressable`, el área táctil colapsa. Fix: tamaño explícito (`w-11 h-11`) en vez de `flex-1`, en los dos pickers (`profile.tsx` del alumno, `settings.tsx` del coach).

### Segundo bug del picker: `borderWidth` descentra el check (2026-08-08)

Ernesto reportó el check del swatch seleccionado ligeramente descentrado. Causa: el anillo de selección (`borderWidth: selected ? 3 : 0`) vivía en la MISMA vista que envolvía al `PressableScale` del ícono — React Native usa box-sizing tipo *border-box*, así que ese borde reduce la caja de contenido de esa vista y empuja el ícono hacia adentro, en vez de crecer hacia afuera. Fix: el anillo pasó a una vista hermana **superpuesta** (`position: "absolute"`, `pointerEvents: "none"`, inset negativo `-3`) en vez de compartir la vista con el ícono — así el tamaño del swatch no cambia al seleccionarlo. Mismo patrón en `profile.tsx` (alumno) y `settings.tsx` (coach).

### Modelo de dos anclas de texto: `Button`/`SwipeableRow` variante `primary`/`brand`

`text-ink-950` (negro) funcionaba bien cuando el único acento posible era cian claro, pero rojo/azul/morado/etc. necesitan texto blanco encima. El color del label ya no es una clase fija: se resuelve en JS (`accent.onBrand`, precomputado por preset en `themePresets.ts` — cian es la única base clara del set) y se aplica con `style`, igual que el ícono.

### Calendario de actividad y saludo — sin key MMKV nueva

`getActivityByDate()` (`progressAggregation.ts`) reutiliza `getSessionHistory()` del Paso 17 en vez de leer `workout_sessions` de cero — filtra `totalSets === 0` a propósito, para no contar la sesión completada vacía del 2026-08-08 (residuo de prueba documentado en `PROGRESS.md`) como día entrenado. El saludo (`getGreeting()` en `home.tsx`) es una función pura sin estado, sin persistencia — se recalcula en cada render.

### `ActivityHeatmap` — por qué el cuadrito tiene techo en vez de tamaño fijo o "llenar como sea"

Fix del 2026-08-08 (reportado por Ernesto en dispositivo físico, no en simulador): la tarjeta se montaba sobre `ResumeWorkoutBubble` cuando había una sesión pendiente. Iteración en vivo, varias vueltas:

1. **Cuadrito fijo de 14px (`weeks=12` sobre ancho fijo)** — la versión original del Paso 21. Ancho de tarjeta no se llenaba (dejaba ~1/3 vacío en pantallas anchas).
2. **Llenar el 100% del ancho variando el cuadrito según `containerWidth`** — resolvía el ancho, pero en el iPhone de Ernesto el cuadrito resultante (~22-32px según el ancho real disponible) hacía la tarjeta demasiado alta.
3. **Cuadrito fijo grande (22px), semanas acotadas 6-8, sin forzar el ancho** — a Ernesto le gustó *visualmente* junto a la burbuja en ese momento, pero seguía sin llenar el ancho completo (mismo problema que la v1, solo que con cuadritos más grandes) y en un dispositivo real con una rutina de varios ejercicios (que empuja todo más abajo que la demo de 1 ejercicio de Ana) la tarjeta volvía a montarse sobre la burbuja.
4. **Encontrada la causa real, en paralelo:** `SCROLL_BOTTOM_INSET` (`src/theme/layout.ts`) estaba subestimado desde su creación en el Paso 16 — el `+40` sobre `TAB_BAR_CLEARANCE` nunca cubrió la altura real de la burbuja (~80px) ni `insets.bottom` (hasta ~34px en dispositivos con home indicator, que la burbuja sí suma a su propia posición pero este padding no). Subido a `+120`. **Esto solo importa si el usuario scrollea hasta el fondo** — no cambia nada en la posición de reposo al abrir la pantalla, que es lo que Ernesto veía primero.
5. **Versión final:** `computeGridLayout()` llena el ancho al 100% (parte de `PREFERRED_WEEKS=8` y calcula el cuadrito exacto para ese ancho) pero nunca deja que el cuadrito supere `MAX_CELL_SIZE=14` — si excede el techo, agrega columnas (más meses de historial) en vez de agrandar el cuadrito. El ancho lleno manda; la altura de la tarjeta (7 filas fijas, así que depende 100% del tamaño de cuadrito) nunca sube del valor que Ernesto ya validó como "cabe sin scroll". `Card` bajó de `padding="lg"` a `"sm"` y los márgenes internos (título, texto de días activos) se recortaron también, en el mismo espíritu de compactar.

**Por qué el techo (no un tamaño fijo ni "lo más grande posible"):** las filas son siempre 7 (días de la semana) sin importar cuántas columnas (semanas) haya — el ancho y el alto de la tarjeta son ejes independientes. Eso significa que "llenar el ancho" y "cuadritos grandes" están en tensión real cuando el ancho disponible es generoso: llenarlo con pocas columnas agranda el cuadrito y sube la altura. La resolución fue agregar columnas (más historial, gratis) en vez de agrandar el cuadrito — llena el ancho sin tocar la altura.

Month labels (fila superior) y day labels (L/M/V a la izquierda) se agregaron en la misma pasada — no existían en la v1. El label de mes usa posición absoluta (`position: "absolute"`) en vez de una celda con `width: cellSize`: el texto ("ago") no cabe en un cuadrito angosto de 14px y envolvía a dos líneas si se le daba ese ancho como caja.

---

## Live Activity de la sesión (Paso 22)

2026-08-08, **en curso** — spike (Fase B) y mapper + widget (Fase C) cerrados; faltan los enganches (Fase D) y docs (Fase E). El estado y lo que falta viven en `PROGRESS.md`; acá va lo que no se deduce del código.

### No se escribe Swift — y el paquete "obvio" es el equivocado

La primera investigación apuntó a **`@bacons/apple-targets`** (ojo: `@bacons/expo-apple-targets` no existe en npm, es un nombre inventado fácil de repetir). Quedó descartado: Expo tiene un paquete propio, **`expo-widgets`**, estable desde SDK 56. Genera el widget extension en el prebuild y expone `createLiveActivity`; **la UI del widget se escribe en TSX** con `@expo/ui/swift-ui`, no en Swift. Si alguien vuelve a plantear "hay que escribir un widget en Swift", esto ya se resolvió.

El `babel-preset-expo` **ya trae** el plugin que lo hace funcionar (`widgets-plugin`), y se auto-activa cuando `expo-widgets` resuelve. También excluye ya las funciones `'widget'` del React Compiler, así que `reactCompiler: true` no estorba.

### Cómo viaja el widget al proceso nativo (esto explica los 3 gotchas)

El plugin de babel busca funciones con la directiva `'widget'` y **las reemplaza por un string** con el código de la función. Ese string viaja a nativo en runtime y se evalúa en un **`JSContext` aparte**, contra `ExpoWidgets.bundle` (un bundle JS propio de la extensión, ~148 KB), **no** contra el bundle de la app.

Consecuencia de diseño: la función `'widget'` es una caja cerrada tipo worklet. Solo ve sus `props` y su `environment`. **Sin imports, sin closures sobre variables del módulo, sin MMKV.** Todo lo que pinte tiene que llegar como prop serializable. Por eso el widget real va en un solo archivo con una sola función, sin factorizar los dos modos en helpers.

### Los tres gotchas

- **⚠️ Caché de Metro tras instalar `expo-widgets`.** El plugin solo se activa cuando `expo-widgets` resuelve, pero `babel.config.js` usa `api.cache(true)` y la caché de Metro se sembró antes de instalarlo. Resultado: la función llegaba **sin stringificar** y `createLiveActivity` tronaba con `ArgumentCastException: The 2nd argument cannot be cast to type String`. El error apunta a la línea del `createLiveActivity` y parece un bug de tipos; no lo es. **Reiniciar Metro con `npx expo start --clear`.** Costó una vuelta entera de depuración.

- **NativeWind NO es un problema — se creyó que sí.** El plan original lo tenía como riesgo principal: `babel.config.js` pone `jsxImportSource: "nativewind"` global, y el widget se evalúa en un contexto sin el jsx-runtime de NativeWind. Descartado leyendo el output real de babel: el plugin stringifica en el `exit` del nodo, así que el string queda con `_jsx`/`_jsxs`/`Text`/`VStack` **desnudos**, que el `JSContext` resuelve desde su propio `globalThis` (el bundle de la extensión hace `Object.assign(globalThis, {...})`). El `require("react-native-css-interop/jsx-runtime")` se queda a nivel de módulo y **nunca entra al string**. No hace falta pragma ni bloque `overrides` en babel.

- **Escribir `@jsxImportSource` dentro de un comentario rompe `tsc`.** TypeScript lo toma como pragma real aunque esté en medio de una frase en prosa (y con backticks alrededor produce el error surrealista `module path 'react\`/jsx-runtime'`). Si hay que mencionar esa directiva en un comentario, escribirla partida o describirla en palabras.

### La limitación que no tiene arreglo sin backend

La API real es `start(props, url)` y `update(props)` — **`start()` no acepta `staleDate`**, contra lo que asumió el plan. Cuando el descanso llega a cero con la app suspendida, el widget se queda en `00:00` hasta que la app despierte: cambiar de modo requiere que JS llame `update()`, y los timers de RN no corren suspendidos. No hay forma de atenuar el contenido viejo. El arreglo real necesita push APNs, y no hay backend. **Se acepta.** No construir un listener de `AppState` para taparlo — hoy no existe ninguno en todo `src/`, y es más maquinaria de la que el síntoma justifica.

### Lo que hizo viable la feature

El descanso ya era **deadline-based** desde el Paso 6: `restEndsAt` (`active.tsx:240`) es un epoch absoluto, no un contador que decrementa. Eso mapea 1:1 con `Text(timerInterval:)`, así que el widget cuenta solo sin JS corriendo. Si alguien "simplifica" el descanso a un contador que resta segundos, rompe la Live Activity además de lo que ya documenta la sección de Workout Mode.

### Fase C — el mapper resuelve nombres de ejercicio, no los recibe ya resueltos

`buildWorkoutActivityProps()` (`src/utils/liveActivity.ts`) recibe `currentStep`/`restTarget` como IDs + posiciones (`{ exerciseId, positionInExercise, totalInExercise }` / `{ exerciseId, setNumber, originExerciseId }`), no strings ya formateados, y resuelve el nombre contra `EXERCISES_CATALOG` internamente, con el mismo fallback `?? "Ejercicio"` que ya usa `exerciseNameFor` en `active.tsx`. Se decidió así en vez de que el futuro hook de la Fase D pre-resuelva los nombres por dos razones: (1) mantiene el mapper con el mismo patrón "lee catálogo + agrega" que `progressAggregation.ts`/`coachDashboard.ts`, en vez de inventar una forma nueva; (2) hace que el caso de plantilla legacy (ejercicio borrado del catálogo) sea trivial de testear con un `jest.mock` de `EXERCISES_CATALOG`, sin tener que simular qué le pasaría el hook real.

**Lo que el mapper NO hace es recalcular `restContext`.** Recibe `restTarget` ya resuelto desde el `restContext` capturado que existe hoy en `active.tsx` (el mismo que arma el texto "Siguiente: Serie X de Y" del modal de descanso, líneas 1055-1060) — la Fase D solo tiene que traducir ese objeto al shape del mapper, no re-derivar el puntero. Recalcularlo en vivo es exactamente el bug ya documentado en Workout Mode (el puntero queda una serie adelantado); el mapper hereda esa regla por construcción, no por comentario.

`shouldUpdateActivity()` compara todos los campos de `WorkoutActivityProps` **excepto que no hay ningún campo de "ahora"** — los relojes tickean nativos vía `timerInterval`, así que dos llamadas con las mismas props significan literalmente "nada cambió", y la función devuelve `false` para que la Fase D no llame `update()` en cada segundo (quemaría el presupuesto de ActivityKit, ver la limitación de arriba).

### El widget en sí — decisiones que no se deducen del archivo

- **Iconos SF Symbols elegidos por antigüedad, no por lo bonitos que son.** `flame.fill` (trabajo) y `hourglass` (descanso) están disponibles desde iOS 13 — el deployment target del proyecto es 16.4, pero symbols más nuevos (`dumbbell.fill` es SF Symbols 4, borderline) no valían el riesgo de un ícono ausente en un componente que no se ve en Jest ni en `tsc`, solo en un dispositivo real.
- **La pastilla de series completadas (`X/Y`) usa `background(accentColor)` + `foregroundColor(onAccentColor)`** — mismo patrón de contraste que `Button`/`SwipeableRow` ya resuelven para el Paso 21 (`accent.onBrand`), aplicado por primera vez dentro de un widget. Sin esto, un preset de acento oscuro dejaría el texto de la pastilla ilegible.
- **Los anchos de `frame()` en los 3 relojes (150pt banner, 46pt compacto, 90pt expandido) son una estimación de una sola pasada, sin verificación visual.** Este paso no incluyó rebuild nativo — el widget no está enganchado a nada ejecutable todavía (el botón `SPIKE` que lo hubiera disparado se borró a propósito al cerrar la Fase B). Revisar en simulador en cuanto la Fase D lo deje observable de verdad, mismo criterio que ya aplicó la iteración en vivo de `ActivityHeatmap`.
- **No se usó el modifier `widgetURL`** dentro del widget aunque existe (`@expo/ui/swift-ui/modifiers/widgets.ts`) — el deep link de vuelta a la app se resuelve al nivel de `start(props, url)` en la Fase D (`buildActivityDeepLink()`), no por región dentro del layout. Si el tap-through no funciona en algunas zonas del Dynamic Island al probarlo, este modifier es el primer sospechoso.

### Fase D — por qué el hook nunca hace `end()` en su propio cleanup

`useWorkoutLiveActivity` no tiene ningún `useEffect` de limpieza que llame `end()` al desmontar. Es a propósito: `active.tsx` se desmonta cada vez que el alumno toca "Salir" (vuelve a Home sin terminar el entrenamiento), y ese es exactamente el caso que la burbuja "Continuar Entrenamiento" existe para cubrir — la sesión sigue "en curso" hasta `handleFinish`/`handleDiscard`, nunca por salir de la pantalla. Si el cleanup del hook terminara la activity, "Salir" apagaría la Live Activity mientras la sesión de datos sigue incompleta, exactamente la misma inconsistencia que ya evita el diseño de `ResumeWorkoutBubble`. El `activityRef` vive en un `useRef` que sobrevive al desmontaje pero no al remount del componente (se reinicia a `null`); por eso el primer efecto intenta adoptar vía `getInstances()` antes de `start()` — así volver a entrar a la pantalla (desde la burbuja) no crea una segunda Live Activity para la misma sesión, se engancha a la que ya estaba viva.

### Fase D — por qué la recuperación de huérfanas no cruza por id

`WorkoutActivityProps` no lleva ningún campo de `sessionId`, y `LiveActivity`/`NativeLiveActivity` (`expo-widgets`) no exponen ningún getter que devuelva el id ni las props con las que se arrancó una instancia — no hay forma de preguntarle a una instancia "¿de qué sesión eres?". Se decidió no necesitarlo: el modelo de datos ya garantiza que un alumno tiene **como mucho una** `WorkoutSession` incompleta a la vez (`findIncompleteSession`, el mismo invariante que usa la burbuja). Entonces la pregunta que `(student)/_layout.tsx` necesita responder al montar no es "¿esta instancia le pertenece a esta sesión?" sino la más simple "¿debería existir alguna Live Activity ahora mismo?" — si `findIncompleteSession` no encuentra nada y `WorkoutActivity.getInstances()` sí devuelve algo, esa instancia es huérfana por definición y se termina sin más verificación.

### Fase D — verificado en simulador, con dos límites reales

`npx tsc --noEmit` limpio y los 118 tests siguen en verde (ninguno nuevo — el hook es casi enteramente efectos con side effects hacia `expo-widgets`, no lógica pura que valga la pena testear en aislamiento, a diferencia del mapper de la Fase C). En simulador se confirmó que entrar a Workout Mode con el hook montado, completar el flujo hasta "Salir", y volver a Home **no crashea y no deja a Metro con ningún error en consola** — el riesgo real de esta fase (que `expo-widgets` tronara al llamar `start()`/`update()` con datos reales de una sesión, en vez del `props` sintético del spike) queda descartado.

**Lo que NO quedó verificado: la Live Activity real en la pantalla bloqueada.** Al bloquear el simulador con la sesión de prueba activa, lo que apareció fue la vieja Live Activity **`SPIKE`** de la Fase B (`41:--`, el bug de dígitos enmascarados que ya se había resuelto en el código) — no la nueva `WorkoutActivity`. La causa no es un bug de la Fase D: el `.app` instalado en el simulador es el binario compilado durante el spike de la Fase B, y **nunca se hizo un rebuild nativo después de que la Fase C agregara el widget `WorkoutActivity` real** — la extensión de Live Activity nueva no está en ese binario, solo la vieja. `WorkoutActivity.start()` está en try/catch (ver arriba, "todo en try/catch" es deliberado) así que esto no truena, pero tampoco produce nada observable. Sigue pendiente, ahora bloqueado en un rebuild nativo (`npm run ios`, ver el gotcha de Native rebuild en `CLAUDE.md`) antes de poder confirmar en pantalla real: (1) que `WorkoutActivity` arranca y se actualiza con datos de sesión reales, y (2) los 3 anchos de reloj (150/46/90pt) que la Fase C dejó sin verificar visualmente.

### Fase D — verificación visual cerrada, y el bug de `expo-widgets` con Push Notifications

2026-08-09. Tras el rebuild nativo del simulador (`npm run ios`), la Live Activity real apareció en la pantalla bloqueada — `WorkoutActivity`, ya no `SPIKE`. Confirmó también los 3 anchos de reloj de la Fase C, aunque el banner quedó con el contenido pegado al borde (`padding({ all: 4 })` era insuficiente); se subió a `padding({ horizontal: 16, vertical: 14 })`.

Al intentar el mismo rebuild en el iPhone físico (`expo run:ios --device`), falló con: `Cannot create a iOS App Development provisioning profile... Personal development teams... do not support the Push Notifications capability`, más una cascada de errores de App Groups/aps-environment. La causa es un **bug real de `expo-widgets`**, no una mala configuración del proyecto: `plugin/build/ios/withPushNotifications.js` llama `mod.modResults['aps-environment'] = 'development'` **incondicionalmente**, dentro de `withEntitlementsPlist`, sin revisar el flag `enablePushNotifications` que sí respeta en el `Info.plist` (`ExpoWidgets_EnablePushNotifications`). Este proyecto nunca pasó esa opción (default `false`), y de todas formas la Live Activity acá es 100% local — nunca se actualiza vía push — así que el entitlement no hacía falta ni por diseño. Cuentas de Apple Developer personales (como la del proyecto) no permiten Push Notifications en un perfil de desarrollo automático, así que el build fallaba solo en dispositivo (el simulador no aplica perfiles de aprovisionamiento, por eso ahí nunca se vio el problema).

**Fix:** plugin local `plugins/withoutPushEntitlement.js` que borra `aps-environment` del `.entitlements` vía `withEntitlementsPlist`. El detalle no obvio: **el orden de ejecución de los mods de Expo config-plugins es inverso al de registro en el array `plugins` de `app.json`.** Se probó primero poniendo el plugin *después* de `"expo-widgets"` (intuitivo: "que corra después para poder borrar lo que el otro agregó") y no funcionó — un `console.log` mostró que ese plugin veía `modResults` vacío, es decir, corría *antes* de que `expo-widgets` agregara el entitlement. Moviéndolo *antes* de `"expo-widgets"` en el array, sí quedó como el último mod en ejecutarse y el borrado se sostuvo. Cada `withEntitlementsPlist(config, action)` envuelve el mod ya acumulado como *inner* y el nuevo `action` como *outer*, y aparentemente Expo resuelve esa cadena de forma que el plugin registrado más temprano termina ejecutándose más tarde — contraintuitivo, no hay que asumir "el orden del array es el orden de ejecución" para mods de Expo.

Como `ios/` es un artefacto de prebuild gitignored, hizo falta `expo prebuild --clean -p ios` para que el plugin nuevo tuviera efecto (mismo gotcha que el de `app.json` → `plugins` ya documentado en `CLAUDE.md`). Con el entitlement fuera, `expo run:ios --device` compiló y arrancó limpio en el iPhone físico.

---

## Diseño de datos y backend (Especificación)

Benchmark contra Hevy cerrado — detalle en la bóveda: `Tareas/Proyectos/gym-app/01 - Benchmark Hevy...`.

Correcciones de esquema aplicadas:
- `student_programs` + `program_days` para la cola de rutinas.
- `template_sets` separado de `template_exercises`.
- `tracking_type` para los 4 modos de registro.
- `personal_records` como **log histórico**, no un valor sobrescribible.
- Auth JWT documentada en `SPECIFICATION.md` §4.
- **IDOR corregido** en `POST /sync-workout`: el `student_id` se deriva del JWT, nunca del body.

---

## Entorno y base técnica

Pasos 1-2 iniciales: Expo + TypeScript + MMKV + NativeWind + Axios, arquitectura de carpetas (`interfaces/`, `database/`, `services/`, `utils/`, `features/`), Stack raíz con Tabs independientes para `(coach)`/`(student)`. Convenciones vigentes en `CLAUDE.md`.

Paso 9 (2026-08-04/05): primeros commits temáticos y arreglo del build nativo. Gotchas de entorno documentados en `CLAUDE.md`.
