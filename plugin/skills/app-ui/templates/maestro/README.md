# Maestro interaction QA template

Screenshots cannot tap or swipe. Any swipe, long-press, undo, drag, prompt or multi-step flow is verified by running the same Maestro flows on every target stack (iOS simulator and Android emulator). Lessons behind this template: `../../references/stack-notes.md` § Interaction QA with Maestro.

## Use
1. Copy this folder to `<project>/shared/maestro/` (`run.sh` finds the project root from git; set `ROOT=` otherwise).
2. Agree the **accessibility-label contract** in the screen spec first (e.g. check circle "Put X in cart" / "Take X out of cart", row "X, qty"), then write flows against those labels. Run `maestro hierarchy` on each stack to see the real labels before writing selectors.
3. Edit `run.sh`: stack list and `APP_ID` per stack (placeholder `com.example.app`; stacks built as separate projects usually have different ids). Edit `lib/start.yaml` (and the Android wait-only copy inside `run.sh`): first-screen label and ready marker.
4. Replace the example flows (`01-add-item`, `02-swipe-undo`) with the screen's real interactions. One flow per behavior, named `0N-name.yaml`.
5. `PLATFORM=ios ./run.sh swiftui`, `PLATFORM=android ./run.sh compose 01-add-item.yaml`. Optional `DEVICE=<udid|adb serial>`. One heavy build or emulator at a time.
6. Syntax check without a device: `maestro check-syntax <flow.yaml>`. Maestro needs JDK 17 (`run.sh` finds it).

## Seed strategy per stack (deterministic start state)
| Stack | iOS | Android |
|---|---|---|
| SwiftUI / Compose | `launchApp: arguments: {-seed: true}`, read `CommandLine.arguments` | `adb shell am start -n <pkg>/.MainActivity --ez seed true` |
| Flutter | `--dart-define=SEED=true` baked at build time | flags file: `run-as <pkg>` writes `app_flutter/flags.txt`, app reads it at startup (debug build) |
| Expo / RN | `EXPO_PUBLIC_SEED=1` baked into a Release build (no Metro) | same Release build, or dev client with Metro env + `adb reverse` + `exp+<slug>://expo-development-client/?url=...` |

`clearState` wipes flag files, so on Android seeding happens in `run.sh` before Maestro starts and `lib/start.yaml` is swapped for a wait-only version.

## Rules that bite
- Maestro taps the **first** match and never reports ambiguity: hide off-screen swipe actions from accessibility until revealed, and give dialog buttons labels distinct from the button that opened them.
- Label regexes match the whole label; `.` does not match newline. Avoid multi-line labels.
- Virtualized lists drop off-screen rows: `scrollUntilVisible` before asserting. RN keeps off-screen children in the tree (rows under a pinned bar look visible): scroll explicitly.
- Android: never an unconditional `hideKeyboard` (sends BACK, pops the screen). Back label differs per platform: use a regex alternation.
- `${VAR}` is not expanded in `takeScreenshot` paths; name shots by flow and step. `run.sh` copies them to `design/shots/maestro/<stack>-<platform>/`.
- Per-platform differences go in `run.sh` patches (sed on the temp copy of the flows), not in forked flows.
- Parallel agents: unique output dirs (done in `run.sh`), no parallel Gradle/Xcode builds.

## Delivery
Report a table: flow x stack x platform = pass/fail (+ shot paths). Ship the flows folder with the project.
