# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project docs — read these, in this order

- **`PROGRESS.md`** — where the project stands and what's next. Short by design; read it at the start of a session.
- **`HISTORY.md`** — **required reading before you modify any screen or module that already exists.** It records product decisions, explicit scope cuts, and hard-won bug fixes that are *not* inferable from the code. Several are things a reasonable person would "fix" and thereby undo on purpose-built behavior — e.g. you cannot add an exercise mid-workout, there is no free manual "next" arrow, and only `is_extra` sets are deletable. It is indexed by module at the top: look up the file you're about to touch and read only that section, not the whole file.
- `ARCHITECTURE.md` — data-flow and offline-first scoping decisions.
- `SPECIFICATION.md` — SQL schema and REST API contracts (designed, not yet implemented).

When you finish a step, put the *state* in `PROGRESS.md` and the *why* in `HISTORY.md`. Don't let `PROGRESS.md` accumulate history — it grew to ~3,900 tokens of mostly-completed work once, with a duplicated step listed as both done and pending, which is how a session ends up rebuilding something that already exists.

## Commands

```bash
npx expo start          # Metro dev server
npm run ios             # expo run:ios — builds AND rebuilds the native binary
npm run android         # expo run:android
npx tsc --noEmit        # typecheck (no test suite exists yet — this is the only automated check)
npm run lint            # expo lint
```

**Native rebuild gotcha:** after changing any dependency that has a native component (Reanimated, Worklets, Expo modules, etc.), you must run `npm run ios` / `expo run:ios` again — relaunching the app on an already-built simulator binary serves a JS bundle that no longer matches the compiled native code and crashes with a low-level JSI/Worklets `SIGABRT` on launch. A plain code change (JS/TSX only, no new native deps) does *not* need a rebuild — just terminate and relaunch the existing binary (`xcrun simctl launch <udid> com.eloeza0483.gymapp`) and Metro serves the fresh bundle.

**Config plugin gotcha (`app.json` `plugins`):** `ios/` and `android/` are gitignored prebuild *artifacts*, and `expo run:ios` only runs prebuild when the directory is missing. So editing the `plugins` array — adding `expo-font`, changing a permission string, etc. — has **no effect** on an existing native dir: the build succeeds, and the feature is silently absent. You must regenerate first:

```bash
LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npx expo prebuild --clean -p ios
```

Verify the plugin actually landed before rebuilding (e.g. `plutil -extract UIAppFonts xml1 -o - ios/gymapp/Info.plist`) — that check is much cheaper than a wasted 10-minute build. This bit during Paso 14: the first font build reported "Build Succeeded, 0 errors" with no fonts in the bundle at all.

**Babel-plugin-activated-by-dependency gotcha (bit during the Paso 22 spike):** `babel.config.js` calls `api.cache(true)`, and `babel-preset-expo` enables some plugins *conditionally on a module resolving* — `widgets-plugin` turns on only when `expo-widgets/package.json` resolves. Installing such a dependency therefore does **not** invalidate Metro's transformer cache, and you get code transformed by the old plugin set with no warning. For `expo-widgets` the symptom was `ArgumentCastException: The 2nd argument cannot be cast to type String` at the `createLiveActivity` call — the `'widget'` function had not been stringified. Fix: restart Metro with `npx expo start --clear` after installing. Suspect this whenever a freshly installed babel-driven feature behaves as if it isn't installed.

**Expo config-plugin mod execution order is inverted from registration order (bit during Paso 22, physical device build):** `expo-widgets` unconditionally adds the `aps-environment` (push) entitlement, which personal Apple Developer accounts can't provision. The fix is a local plugin (`plugins/withoutPushEntitlement.js`) that strips it via `withEntitlementsPlist` — but it only works placed **before** `"expo-widgets"` in the `app.json` `plugins` array, the opposite of what you'd expect ("run after to undo what the other one added"). Each `withEntitlementsPlist` call wraps the already-accumulated mod chain as *inner* and its own action as *outer*, so the plugin registered earlier in the array ends up executing later. Don't assume array order is execution order for Expo config-plugin mods — verify with a `console.log` inside the mod if a plugin's edit doesn't seem to take effect. Detail in `HISTORY.md` → *Live Activity (Paso 22)*.

**`pod install` encoding gotcha:** if a fresh terminal has no `LANG`/`LC_ALL` set to UTF-8 (missing from `~/.zshrc`/`~/.profile`), CocoaPods throws `Encoding::CompatibilityError` normalizing the project path — not a project bug, machine config. Fix: `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npx pod-install`.

**Never use Expo Go** — this project has custom native modules (`react-native-mmkv`, `expo-symbols`, `expo-glass-effect`) that Expo Go can't load. Always use `npm run ios`/`expo run:ios` (development build). If the simulator shows an "Expo Go" banner or Metro loops "connection terminated... not responding", that's a stale Expo Go session stuck in the simulator, not a stuck build — check whether `xcodebuild`/`clang` is actually still running before assuming the build is hung.

## Workflow

At the end of a working session (a meaningful chunk of changes, not every single edit), if there are uncommitted changes, proactively suggest making a commit rather than waiting to be asked — this project has a history of real work piling up uncommitted across sessions (see `git log` vs. `PROGRESS.md` steps for examples).

## Architecture

**No backend yet.** Everything is local-first placeholder data via `react-native-mmkv`, wrapped by `src/database/localStore.ts` (`set`/`getObject<T>`/`getString`/`delete`). Every domain collection (`routine_templates`, `student_programs`, `program_days`, `workout_sessions`, `session_exercises`, `session_sets`) is stored as one whole JSON array under a single string key — the universal write pattern is read-the-array, map/filter/append, write-the-whole-array-back (see `src/utils/workoutSession.ts` or `src/app/(coach)/programs/assign.tsx` for the canonical example). There is no auth: `CURRENT_STUDENT_ID` (`src/constants/students.ts`) and a hardcoded `"coach-1"` stand in for the logged-in user until real JWT auth ships (planned design is in `SPECIFICATION.md` §4).

**Domain types** live in `src/interfaces/workout.ts` (single source of truth — read it before adding fields). Key relationships: `RoutineTemplate` → `TemplateExercise[]` → `TemplateSet[]` is what a Coach builds; `StudentProgram` + `ProgramDay[]` is the assigned queue for a student (`current_position` points into the queue and wraps circularly — normalize with modulo at *read* time, e.g. `home.tsx`, never store an out-of-range value); `WorkoutSession` + `SessionExercise[]` + `SessionSet[]` is what actually gets logged during a workout, built from a template via `src/utils/workoutSession.ts`. Some pre-redesign template data only has the legacy `target_sets`/`target_reps`/`target_rpe` fields and no `id`/`sets[]` — code that iterates exercises/sets must tolerate this (see the fallback synthesis in `createWorkoutSession`).

**Navigation pattern:** both `(coach)` and `(student)` follow the same shape — a root `_layout.tsx` `Stack` (`headerShown:false`) wraps a `(tabs)` group (`expo-router/unstable-native-tabs` `NativeTabs` — real Liquid Glass on iOS / Material 3 on Android, not a custom JS tab bar) plus sibling `Stack.Screen`s for full-screen flows pushed on top of the tabs (`templates/create`, `programs/assign` for the coach; `workout/active` for the student). Pushed screens build their own header row (Cancel/title/Save-style) since the Stack has no native header. When adding a new full-screen flow, follow this pattern rather than nesting it inside a tab.

**Design system** lives in `src/theme/`. Brand color is cyan `#27C8F5` (Tailwind token `brand-*`, 50–950) and backgrounds are pure black (`ink-*`, 700–950); text greys use Tailwind's default `neutral-*`. The convention is **`ink-*` for surfaces/borders, `neutral-*` for type**.

- `tailwind.config.js` is the source for anything you write as a `className`.
- **`src/theme/tokens.ts`** is the source for everything NativeWind *cannot* style and that needs a literal color: `tintColor` on `SymbolView`, `placeholderTextColor`, `Switch` props, `NativeTabs` colors, `interpolateColor`, and `StyleSheet.create`. Prefer the semantic aliases (`colors.brand`, `colors.onBrand`, `colors.iconMuted`, `colors.textPlaceholder`…) over the raw scales — never re-hardcode a hex. The two files are mirrors: change one, change the other.
- `src/theme/layout.ts` holds `TAB_BAR_CLEARANCE` / `SCROLL_BOTTOM_INSET` (the native tab bar exposes no height, so screens with scroll must reserve room for the floating resume bubble).

**Typography:** Inter, embedded natively via the `expo-font` config plugin in `app.json` (assets in `assets/fonts/`, OFL license included). **Gotcha that will bite you:** Inter's static TTFs do *not* share one internal family — `400Regular`/`700Bold` are family `Inter`, but `600SemiBold` is family `Inter SemiBold` and `900Black` is family `Inter Black`. So `fontFamily: "Inter"` + `fontWeight: "900"` silently renders Bold. The fix is in `src/theme/fonts.js`: a Tailwind plugin redefines the `font-*` utilities to set the correct *family* alongside the weight, so existing `font-bold`/`font-black` classes keep working untouched. Android mirrors the same family names via `android.fontDefinitions` in `app.json`. Scale is 4 weights — `font-medium` collapses to regular and `font-extrabold` to bold. For `StyleSheet.create` (which bypasses Tailwind), import `InterFamily` from `@/theme/fonts`.

**`design-system/gym-tracker/MASTER.md`** (generated by the `ui-ux-pro-max` skill) is stale and describes an unused orange/green palette — do not use it. Icons are `expo-symbols` `SymbolView` with `sf`/`md` dual names for `NativeTabs.Trigger.Icon`.

**NativeWind v4 gotcha:** `space-x-*` / `space-y-*` are no-ops — use `gap-*`.

**Offline-first is scoped to `(student)` only** (product decision, see `ARCHITECTURE.md`) — the Coach side treats MMKV as a read cache, not a sync-required source of truth.

Path alias `@/*` → `src/*` (see `tsconfig.json`).
