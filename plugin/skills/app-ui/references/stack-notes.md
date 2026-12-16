# Stack notes (learned building one list screen in 4 stacks, 2026-12)

Read the sections for the stack you build before the first run. Versions named here are as of the Corredor test (Dec 2026: Xcode 26 / iOS 26, Flutter 3.5x, an Expo SDK 5x / RN 0.8x build, AGP 8.x / Compose BOM 2025.09); check the installed SDK (`flutter analyze`, release notes, changelog) before relying on a number.

## All stacks
- **Fixed bottom bars at accessibility sizes**: a pinned bar with a total and a button can fill the screen at AX3+. One rule: cap the bar's font scaling at the factor below (bottom bar 1.5×); if it still does not fit at the largest size, move it into the end of the scroll content. List content itself always scales fully.
- **Chrome vs content scaling**: list rows scale without caps; bars, the large title and fields may cap (e.g. nav 1.3×, bottom bar and field 1.5×, title 2×) so the title doesn't break mid-word.
- **Icons**: verify every icon name visually in a screenshot. Unknown SF Symbols render blank; Material names can look wrong (`egg` reads as a drop). One product on several stacks gets different glyphs from SF and Material; when parity matters, draw one icon set for the brand (SVG → SF custom symbols / vector drawables / RN SVG).
- **Getting to states without taps** (`simctl` cannot tap or swipe): debug-only launch flags or env vars for seed data, open route, expanded sections and scroll-to-end. Reset app data between seeded runs (`simctl uninstall`, `adb shell pm clear`).
- **Clean shots**: `xcrun simctl status_bar <udid> override --time 9:41`; Flutter `debugShowCheckedModeBanner: false`. `simctl ui <udid> appearance` and `content_size` persist across launches: reset them afterwards.
- **Disk**: an Android emulator needs ~7.4 GB free for its data partition (and rewrites `config.ini`); several simulators plus builds in parallel can fill a small disk. Check `df -h` before starting.
- The Simulator's "connect hardware keyboard" is global: with it on, the soft keyboard never shows in shots. Flip it only when no other simulator is in use, or note the keyboard state as not captured.
- Specs must give stepper steps per unit (e.g. 1 for un/pct, 0.5 kg/L, 50 g/ml) and say what to show for units outside the chip set.
- Spec writing: check comp content against domain rules before shooting (e.g. `suggest` excludes items already pending, so a comp showing them can't be reproduced).
- Fresh simulators show the "Slide to type" keyboard intro: `xcrun simctl spawn <udid> defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true`.
- Status bar override `--time 9:41` still renders "09:41" in a 24 h locale.
- **Interactions are unverified by screenshots alone** (simctl cannot tap or swipe): swipe, long-press, undo, prompts. Use a cross-stack UI flow runner (see Interaction QA with Maestro) to run the same YAML flow on every stack and capture its screenshots.

## SwiftUI (iOS 26)
- A custom-font large title cannot go through `navigationTitle`: put the title in the content and keep the bar title empty. iOS 26 then shows the back button without its text, so supply a back button with the parent title, or set the previous screen's title.
- Toolbar items sit in Liquid Glass pills: keep them, do not paint the bar.
- xcodegen with `GENERATE_INFOPLIST_FILE`: register fonts via the target `info:` block (`UIAppFonts`); with an asset catalog and no AppIcon set `ASSETCATALOG_COMPILER_APPICON_NAME: ""` or add the icon.
- The font's PostScript name is not the file name: `fc-scan --format '%{postscriptname}\n' font.ttf` (Archivo 800 static = `ArchivoSemiBold-ExtraBold` in one build).
- `swipeActions` only works inside `List`: on a custom-styled screen use `List(.plain)`, hide the row insets and separators and `.scrollContentBackground(.hidden)`, and draw the card background inside the row (`listRowBackground` ignores insets); round only the outer corners with `UnevenRoundedRectangle`.
- iOS 26 non-full sheet detents float inset with rounded bottom corners and `.medium` can clip content: measure with `onGeometryChange` and use `.presentationDetents([.height(h), .large])`.
- Wait ~5 s after launch before capturing a sheet opened by a launch flag (mid-slide otherwise).
- A `TextField` with `.fixedSize()` sizes to its placeholder: size it with a hidden `Text` of the value and overlay the field.
- Rows with two targets (check + name): the check is its own 44 pt button and the rest of the row another button, each with its own accessibility label.

## Jetpack Compose
- Typography: use `sp` for `lineHeight` and `letterSpacing`. Mixing `em` with M3 `OutlinedTextField` (which lerps its label style) crashes with "Cannot perform operation for Em and Sp".
- `enableEdgeToEdge()` + `Scaffold(contentWindowInsets = WindowInsets.safeDrawing)`; the bottom bar adds `navigationBars` padding.
- Android idiom: top-bar back is an arrow icon with no text; do not copy the iOS "‹ Listas".
- First boot can show "System UI isn't responding": wait or relaunch before shooting.
- M3 `OutlinedTextField(label = …)` can still crash with "Em and Sp" when custom and default M3 styles mix: prefer `placeholder` or `BasicTextField`.
- Full-height `ModalBottomSheet` draws under the status bar: add `Modifier.statusBarsPadding()`.
- `SwipeToDismissBox` in a `Column.forEach` without `key(item.id)` leaves the dismissed state on the next row.
- `adb shell am start --es k "2 lei"` splits at spaces: quote twice (`"'2 lei'"`).
- Cold starts after `pm clear`/install/night-mode switch can take 20 s+: wait before `screencap`.
- IME hidden with a hardware keyboard: `settings put secure show_ime_with_hard_keyboard 1` (restore after).
- `FocusRequester.requestFocus()` in the first `LaunchedEffect` may no-op: short delay.

## Flutter
- As of the Corredor test (Dec 2026), `flutter analyze` flagged both `package:flutter/material.dart` and `package:flutter/cupertino.dart` as deprecated in favour of `material_ui` / `cupertino_ui`; check `flutter analyze` and the Flutter changelog for the installed SDK. `CustomSemanticsAction` needs `package:flutter/semantics.dart`.
- Material text on iOS looks too wide: set SF tracking per size in the `TextTheme` (e.g. 17 pt −0.43, 15 pt −0.23, 13 pt −0.08).
- `SIMCTL_CHILD_*` env vars may not reach a Flutter debug app; `--dart-define` needs a rebuild per state. A flags file in the app's data container (`simctl get_app_container <udid> <bundle> data`) works for screenshot states.
- `FractionallySizedBox` in an aligned `Container` collapses without `heightFactor: 1`.
- In a `Row`, `Spacer` + `Flexible` split space 50/50: use `Expanded` + `textAlign: end`.
- Modal sheets with fields: pad by `MediaQuery.viewInsets.bottom`, `keyboardDismissBehavior: onDrag`.
- Rows with two targets: two `GestureDetector`s in `IntrinsicHeight` (stretch) and a custom semantics action for the second.
- `flutter build ios` under load can sit minutes on "Running Xcode build…": not hung.
- Never `dispose()` a dialog's `TextEditingController` right after `await showDialog`: the exit animation still uses it (Android red screen `_dependents.isEmpty`). Dispose after the route finishes.
- Use platform icons per OS (`Icons.share` on Android, `CupertinoIcons.share` on iOS).

## React Native / Expo
- Development build (`npx expo run:ios --device <udid>`) when you need SF Symbols (`expo-symbols`) or native fonts; run `expo start` without `CI=1` or reload is off.
- iOS 26 glass back button ignores `headerTintColor`.
- Newer RN typings (as of the Corredor test, Dec 2026): `useRef<React.ComponentRef<typeof TextInput>>(null)`; check the installed RN version.
- Legacy `expo-file-system` `documentDirectory` throws: use the `File` / `Paths` API.
- `formSheet` + ScrollView beside a pinned footer renders blank (RNScreens resizes the direct ScrollView child): wrap the content in a `collapsable={false}` View.
- RNGH 3.x has only `ReanimatedSwipeable`: add `react-native-reanimated` and `react-native-worklets` as direct deps and rebuild native.
- `Alert.prompt` is iOS-only: text prompts need a small modal for Android.
- Percentage widths + gaps overflow RN grids: compute tile width from `onLayout`.
- Dev client deep link to reach a bundle: `xcrun simctl openurl <udid> "<app-scheme>://expo-development-client/?url=http%3A%2F%2Flocalhost%3A<port>"` (the scheme the app registers, not the slug). `EXPO_PUBLIC_*` flags are baked at bundle time: restart Metro with `--clear` per state.
- iOS ⋯ menu: `ActionSheetIOS` over a custom popover.

## Interaction QA with Maestro (round 3, iOS verified on SwiftUI/Flutter/Expo)
- **Agree an accessibility-label contract across stacks before writing flows** (e.g. check circle "Pôr X no carrinho" / "Tirar X do carrinho", name "X, qty[, preço]", same wording for confirm buttons). Put it in the screen spec. Frameworks merge elements by default (Flutter `Semantics`/`MergeSemantics`, RN `accessible`, SwiftUI `.accessibilityElement(children: .combine)`): a row with two tap targets needs two separate elements.
- Maestro taps the **first** match and never fails on ambiguity: hidden swipe actions exposed to accessibility (RN), a button behind a dialog with the same label, or two "Concluir" buttons silently hit the wrong thing. Hide off-screen actions from accessibility until revealed; give dialog buttons labels distinct from the screen button that opened them.
- Label regexes must match the whole label; `.` does not match `\n`, so avoid multi-line labels (section header "Nome, N", not "Nome\nN"). Icons can leak into labels ("add, Nova lista"): label the button explicitly.
- Virtualized lists drop off-screen rows from the hierarchy: `scrollUntilVisible` before asserting.
- `takeScreenshot` writes inside the output dir: pass `--test-output-dir` and copy PNGs out.
- `clearState` wipes flag files: bake seed flags at build time (Flutter `--dart-define`, Expo `EXPO_PUBLIC_*` in a Release build, no Metro) or pass `launchApp` arguments (SwiftUI `-seed`).
- `maestro hierarchy` shows the real labels; use it before writing selectors. Maestro needs JDK 17 (`JAVA_HOME`).
- Parallel agents must use unique scratch paths (`/tmp` logs, `~/.maestro/tests` collide).
- Android: `hideKeyboard` sends BACK when no keyboard is up and pops the screen; only call it after typing. Do not seed via `launchApp clearState`: Compose intent extras (`--ez seed true`), Flutter `run-as <pkg>` writing `app_flutter/flags.txt`, Expo Metro env + `am start -d "exp+<slug>://expo-development-client/?url=..."` with `adb reverse`.
- Write the flows once with platform-neutral labels (back = "Voltar"/"Navigate up"/"Listas" regex) or keep a small per-platform patch wrapper (`shared/maestro/android/run.sh`). `${VAR}` is not expanded in `takeScreenshot` paths.
- RN keeps off-screen children in the a11y tree, so `scrollUntilVisible` may "see" rows hidden under a pinned bottom bar: scroll explicitly. Hide unrevealed actions on both platforms: `accessibilityElementsHidden` (iOS) **and** `importantForAccessibility="no-hide-descendants"` (Android).
- Don't run parallel Gradle/Xcode builds from several agents on one machine (load ~100, emulator ANR). First Flutter/Expo Android debug builds take 15–35 min (NDK/SDK downloads).

## Icon library across stacks (Corredor, Lucide, Dec 2026)
- Registry check first: Lucide had current packages for RN (`lucide-react-native`) and Flutter (`lucide_icons_flutter`), a community SwiftUI port (`lucide-swift`, weekly releases), and only a stale Compose package (`com.composables:icons-lucide-android`, a year behind: carrot, croissant, snowflake drawn differently). Fix: convert the library's `lucide-static` `icon-nodes.json` of the same version into vector drawables. Phosphor lost on Flutter (stale) and Compose (no package).
- Expo: `react-native-svg` is native, needs a dev-client rebuild; undefined `facebook::react::Sealable` symbols at link → delete `ios/Pods` and `ios/build`, `pod install`.
- Flutter: `lucide_icons_flutter` ships one font per stroke weight; the default import is weight 400.
- SwiftUI: the Lucide shape has a fixed size; drive it from `@ScaledMetric` and always pass `color:` (it may not inherit `foregroundStyle`).
- Compose: `ImageVector.vectorResource` needs a `@Composable` context; vector drawables with `strokeColor="#FF000000"` take their color from `Icon(tint = ...)`.
- Don't `simctl uninstall` a dev client to reset data; reinstalling needs a rebuild.
