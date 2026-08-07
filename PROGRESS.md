# Estado del proyecto — gym-app

> **Este archivo responde dos cosas: dónde está el proyecto y qué sigue.** Es lo que se lee al abrir una sesión.
>
> El *por qué* de lo ya construido (decisiones de producto, recortes de alcance, bugs que costaron encontrar) vive en `HISTORY.md`, indexado por módulo. **Antes de modificar una pantalla que ya existe, busca su sección ahí** — hay decisiones que se revertirían sin querer.

---

## 📌 Dónde está el proyecto

Expo SDK 57 (React Native 0.86) + NativeWind v4 + MMKV. **Sin backend: todo local-first vía MMKV.** Guardia de sesión por MMKV que redirige a Coach o Student al abrir.

**Coach** — gestión de plantillas completa, gestión de alumnos (estado de acceso, pausa/reactivación, switch de auto-progresión, código de invitación), asignación de programas por cola. Dashboard y Ajustes son stubs.

**Student** — Home con la siguiente rutina de la cola, Workout Mode completo (registro serie por serie, descanso, animaciones, haptics), biblioteca de ejercicios de solo lectura, navegación nativa de 3 pestañas (Inicio/Progreso/Perfil), Perfil editable. **Progreso es un stub.**

**Sistema de diseño** — Paso 14 cerrado: tokens, Inter embebida y 11 primitivos en `src/components/ui/` (barril en `index.ts` — importa siempre desde ahí). Paso 15 en curso: 1 de 15 pantallas migradas.

**Tests** — 33 tests (Jest + `jest-expo`), `npm test`. `tsc --noEmit` limpio.

---

## 🎯 Qué sigue

### Paso 14 — Fundación del sistema de diseño (cerrado 2026-08-07)

Lo motivó este diagnóstico: el repo **no tenía ni un solo componente de UI reutilizable**. Todo inline → el header "Cancelar/título/Guardar" copiado **7 veces**, la tarjeta `bg-ink-900 border border-ink-800` **19 veces** con 4 radios y 6 paddings distintos, el botón primario con **3 geometrías**, y **5 implementaciones** del mismo empty state. Sin arreglar eso, cada cambio visual hay que hacerlo en N lugares.

- **14.1 Tokens** — `src/theme/tokens.ts` como fuente única de los ~60 hex que NativeWind no puede estilar, con alias semánticos. `src/theme/nativeTabs.ts` deduplica el tema de las dos barras.
- **14.2 Limpieza** — 12 archivos muertos del template de Expo borrados, junto con el segundo sistema de color paralelo de `constants/theme.ts`.
- **14.3 Tipografía** — Inter embebida nativamente, 4 pesos, con las ~130 clases `font-*` existentes intactas.
- **14.4 Primitivos** — 11 componentes en `src/components/ui/`, con barril en `index.ts`. `safeHaptic` extraído a `src/utils/haptics.ts` junto a atajos por intención (`haptics.selection/medium/success…`).
- **14.5 Arreglos** — `gap-*` en vez de `space-x/y-*` (que no funcionan), `GestureHandlerRootView` en la raíz, `TAB_BAR_CLEARANCE` compartido, tab bar dark-only.

### 🎯 Paso 15 — migrar las 15 pantallas a los primitivos (en curso)

*Es el paso donde el cambio visual se vuelve evidente.*

**Hecho — `(student)/exercises/library.tsx`** (1 de 15). Migrada a `Screen`, `ScreenHeader` (`stacked`), `SearchBar`, `Card`, `EmptyState` y `PressableScale`, más el empty state que le faltaba (búsqueda sin resultados dejaba la pantalla en blanco). Verificada en simulador.

Esa primera migración **destapó un bug de fondo en `PressableScale`**: NativeWind descartaba su `className` en silencio y todo lo tocable salía sin fondo ni borde. Está arreglado y documentado en `HISTORY.md` → *Primitivos de UI*; léelo antes de tocar ese archivo.

**Pendientes (14):** resto del alumno (`home`, `profile`, `exercises/[id]`) → coach (`students`, `templates/index`, `templates/create`, `programs/assign`) → `index.tsx` de arranque. `workout/active.tsx` (1200+ líneas) se migra **al final y parcialmente** — solo header, botones y tarjetas; su lógica de animación es la referencia del sistema, no algo a reescribir.

Candidato a primitivo nuevo detectado en el camino: los **chips de categoría** están duplicados palabra por palabra entre `library.tsx` y `templates/create.tsx`. Extraer un `Chip` al migrar `create.tsx` (el array `categories` sí se queda duplicado a propósito, ver el comentario en el código).

### Después del 15
- **Paso 16** — patrones móviles: bottom sheets (vía `formSheet` de expo-router, sin dependencia nueva), swipe en listas (`ReanimatedSwipeable`, ya instalado), skeletons y pull-to-refresh.
- **Paso 17** — Progreso del alumno real (historial + PRs). Los datos ya existen en MMKV y `getPreviousPerformanceForExercise` ya sabe leerlos; el trabajo es agregación + visualización.
- **Paso 18** — Dashboard del Coach.
- **Paso 19** — Ajustes del Coach (`ProfessionalProfile` editable).

Plan detallado de los pasos 15-19: `~/.claude/plans/vectorized-stargazing-kernighan.md`

### Backlog sin romper en pasos

Auto-Progression real (hoy el switch solo guarda la preferencia), y todo el backend (API REST + Postgres + motor de sync). Ver la bóveda: `Tareas/Proyectos/gym-app/00 - Resumen gym-app.md` § "Funcionalidades planeadas".

---

## ⚠️ Notas de entorno vigentes

**Simulador (2026-08-06):** se limpió por accidente el directorio MMKV completo, lo que borró la plantilla/programa de demo ("Rutina de pecho principiantes" asignada a Ana Morales) — solo en el simulador, no afecta código ni repo. **Para ver la Home del alumno con rutina hay que crear una plantilla y asignarla desde el flujo de Coach primero**, si no solo aparece el empty state.

**Dispositivo físico (2026-08-07):** el iPhone de Ernesto (iPhone 16 Pro Max) ya tiene un build al día, con el Paso 14 incluido. Gotchas para la próxima vez:
- `xcrun xctrace list devices` puede mostrar el iPhone como **"Offline" aunque esté conectado y pareado**. Usar `xcrun devicectl list devices` para el estado real.
- A `expo run:ios --device` hay que pasarle el UDID en formato `xctrace` (`00008140-...`), **no** el identifier de `devicectl`.
- Si falla con `Cannot launch ... because the device is locked`, **el build y el install sí completaron** — solo hay que desbloquear el teléfono y relanzar con `xcrun devicectl device process launch --device <UDID> com.eloeza0483.gymapp`. No hace falta recompilar.

Los gotchas de build (prebuild, Pods/LANG, Expo Go) están en `CLAUDE.md`.
