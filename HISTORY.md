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
`(student)/workout/active.tsx` | [Workout Mode](#workout-mode-studentworkoutactivetsx) — **la más importante, hay 5 decisiones de producto que revertirías sin querer**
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
- Pausar **preserva** el `payment_method` para que reactivar lo restaure (`getStatusActionConfig`).
- **Fuera de alcance por decisión explícita del usuario:** cambiar el `payment_method` de un alumno existente no es editable desde la UI — se fija en el seed.
- El `Switch` de Auto-Progresión **solo guarda la preferencia en MMKV; no dispara ninguna lógica todavía.**
- Código de invitación con copiar vía `expo-clipboard`.

---

## Asignación de Programa (Coach)

Paso 1.5 (2026-08-02). `(coach)/programs/assign.tsx`.

- El Coach arma una cola de plantillas (`StudentProgram` + `ProgramDay[]`), **repetibles** y reordenables — un programa real alterna las mismas rutinas (Push, Pull, Legs, Push…).
- `students.tsx` muestra "Día N de M".
- `professional_id: "coach-1"` sigue hardcodeado (placeholder hasta que exista auth real).

---

## Módulo de Plantillas (Coach)

Paso 3 del bloque inicial. `(coach)/templates/create.tsx`.

- Series granulares (Normal / Calentamiento / Drop / Al Fallo), reorden, superseries, buscador en modal nativo, iconos `expo-symbols`.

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

11 componentes en `src/components/ui/`, más `src/utils/haptics.ts`. Decisiones que no se deducen del código:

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
