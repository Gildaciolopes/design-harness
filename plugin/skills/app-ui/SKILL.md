---
name: app-ui
description: Design and build native app screens from an approved brand: detect the platform and stack (SwiftUI, UIKit, Jetpack Compose, React Native/Expo, Flutter), turn DESIGN.md tokens into platform code, show 3 directions for one key screen before building the flow, follow platform conventions (navigation, safe areas, Dynamic Type and font scale, touch targets, system materials, dark mode) and pass app QA gates. Use when the user asks for an app screen, app UI, mobile app design, iOS or Android interface, onboarding, home screen of an app, tab bar, app theme, "tela do app", or to restyle an existing app. Requires BRAND.md and DESIGN.md.
---

# atelie · app-ui

You design app screens; the user decides by looking. Same lesson as the web (BACKLOG #17): never build the whole flow before one key screen's direction is approved. An app built unapproved comes out as the generic template: gradient onboarding carousel, cards everywhere, brand reduced to an accent color.

Speak the user's language; ask questions in plain words ("the bar at the bottom", not "tab bar" if they are not technical).

## 1. Preconditions

1. `BRAND.md` and `DESIGN.md` exist (root or `docs/brand/<brand>/`). Missing BRAND.md: run `brand-strategy`. Missing DESIGN.md: run `color-type`.
2. Read `../studio/references/anti-ai-look.md` (relative to this skill's base directory) and § App anti-AI-look below. Use the installed `apple-design` skill for interaction feel and motion; it applies on Android too, with platform conventions on top.
3. **Detect the platform and stack before drafting** (look, do not ask what the code already says):
   - SwiftUI / UIKit: `*.xcodeproj`, `Package.swift`, `*.swift`. Read the deployment target (`IPHONEOS_DEPLOYMENT_TARGET`, `platforms:`): it decides which APIs exist (iOS 26 = Liquid Glass, `ConcentricRectangle`).
   - Jetpack Compose: `build.gradle(.kts)` with `compose`, `targetSdk` (35+ = edge-to-edge enforced).
   - React Native / Expo: `package.json` with `react-native` or `expo`, `app.json`/`app.config.*`.
   - Flutter: `pubspec.yaml`.
   - No code yet: ask which platforms ship first (iOS, Android, both) and recommend a stack only if asked.
4. Inventory existing screens (screenshots, Figma links, the running app). Evidence, not decision: ask what stays.
5. Real content: real names, real numbers, real empty states. No lorem ipsum, no fake stats.

## 2. Tokens → platform code

DESIGN.md is the source; write the theme once, in the project's own idiom, and use only tokens in screens:

| Stack | Where tokens go |
|---|---|
| SwiftUI / UIKit | Color sets in the asset catalog (light + dark appearances), a `Theme` with spacing/radius constants, text styles mapped to Dynamic Type (SwiftUI: `.font(.body)`, or `Font.custom(_:size:relativeTo:)` for brand fonts; UIKit: `UIFontMetrics(forTextStyle:).scaledFont(for:)` with `adjustsFontForContentSizeCategory = true`) |
| Compose | `MaterialTheme` (`ColorScheme` light/dark from the palette, `Typography`, `Shapes`), spacing in a `CompositionLocal` or object |
| React Native / Expo | one `theme.ts` (colors per scheme via `useColorScheme`, spacing, radius, type scale), consumed by a styled wrapper or `StyleSheet` |
| Flutter | `ThemeData` + `ColorScheme` (light/dark), `TextTheme`, `ThemeExtension` for brand-only tokens |

- Keep the semantic roles from DESIGN.md (`primary`, `surface`, `on-surface`…), never raw hex in screens.
- Dark mode is a second palette, not an inverted one: generate it with `palette.mjs` and read its contrast table, then `npx -y @google/design.md@latest lint DESIGN.md`.
- Brand fonts must scale with the system text size: register them for Dynamic Type (iOS) and use `sp` (Android) / `allowFontScaling` (RN, default on) / `textScaler` (Flutter).
- Nested radii follow `../color-type/SKILL.md` § Nested radii, written per platform with `../color-type/references/nested-radii.md`.

## 3. Three directions, one key screen

Pick the screen that carries the product (usually home or the core action, not the login). Build 3 directions of that one screen with real content:

- Each differs in structure and idea, not in color swap; each has a one-line principle ("the list IS the product: big type, no cards").
- Fastest faithful comp: SwiftUI `#Preview` / Compose `@Preview` / Expo screen when the project runs; otherwise a 390×844 HTML comp per direction rendered with `page-shot.mjs` (mobile shot), clearly labeled as a comp.
- Render light and dark. Show the three side by side with `present.mjs`, `open` it, recommend one, ask for a number.
- Run the art-director agent on the PNGs before showing.

Checkpoint: user picks a number. Loop on this screen until approved, then build the rest of the flow one screen per round.

## 4. Platform conventions (follow them, then express the brand inside them)

- **Navigation**: tab bar (iOS) / navigation bar (Android) for the few top-level destinations: Material says 3–5; Apple gives no number but says fewer is easier and to avoid the overflow "More" tab; stack navigation inside; sheets for focused sub-tasks. Do not invent a custom bottom bar that breaks back gestures, the home indicator or accessibility.
- **Safe areas / edge-to-edge**: content draws behind the status and navigation bars, controls stay inside the safe area (iOS `safeAreaInset`, Android `WindowInsets`, RN `react-native-safe-area-context`, Flutter `SafeArea`). Android 15 with `targetSdk` 35 forces edge-to-edge; with `targetSdk` 36 on Android 16 the opt-out is gone.
- **Touch targets**: 44×44 pt (iOS default; HIG floor 28×28) / 48×48 dp (Android), even when the visible icon is smaller.
- **Text size**: layouts survive the largest accessibility text sizes (iOS accessibility sizes AX1–AX5, Apple asks for at least 200% where possible; Android 14+ font scale up to 200%, nonlinear): text wraps, rows grow, nothing truncates important content, horizontal stacks fall back to vertical.
- **System materials**: on iOS 26 the standard bars, tab bars and sheets already use Liquid Glass; keep glass for the controls layer floating over content, never on the content itself, and do not paint custom backgrounds on bars. Do not fake glass with blur on older targets or on Android. (Sources: Apple "Adopting Liquid Glass" and HIG Materials.)
- **Platform idioms over sameness**: SF Symbols on iOS, Material Symbols on Android (or one custom icon set drawn for the brand); platform date/time pickers, share sheets, haptics.
- **Motion**: springs and interruptible transitions per `apple-design`; respect reduce-motion (iOS) / remove-animations (Android) settings.

## 5. App anti-AI-look

On top of `anti-ai-look.md`, an app screen fails review when it has:

- A 3-slide onboarding carousel with gradient blobs and generic claims before the user sees the product. Prefer the product itself, with a single sentence.
- Everything in a card: same radius, same shadow, same padding, stacked. Lists, sections and plain type are allowed.
- A dashboard of fake stats and progress rings that the product does not actually compute.
- Purple-to-blue gradients, glassmorphism on content, emoji as icons, a mascot added because "apps have one".
- The brand only as an accent color on a default template. The brand's shape language (logo geometry, radius family, type) should be visible in at least one signature element.
- Custom controls that look nice and break platform behavior (back swipe, Dynamic Type, VoiceOver/TalkBack).

## 6. QA gates (every round)

- Screenshots from the simulator/emulator, then `Read` the PNGs: iOS `xcrun simctl io booted screenshot shot.png`; Android `adb exec-out screencap -p > shot.png`; Expo/RN also runs on these; previews count when the app does not run yet.
- Light and dark; largest accessibility text size; smallest supported device (e.g. iPhone SE width) and a large one.
- Screen reader: every control has a label (`accessibilityLabel`, `contentDescription`, `Semantics`); order makes sense.
- Contrast from DESIGN.md is proven; no off-token colors. Touch targets measured, not guessed.
- Nested radii: for each card/button/image pair near a corner with gap ≤ 24, `r_inner = max(0, r_outer − gap)` (±1), gap = padding + border; exemptions per `../color-type/SKILL.md` § Nested radii.
- Project checks: build, typecheck, tests. Fix before showing.

## 7. Delivery

- **App icon** from the approved symbol: `logo-svg` § kit and `kit-export.mjs` (rounded-square construction in `../logo-svg/references/construction.md`). iOS: 1024×1024 master; dark and tinted appearances since iOS 18; on iOS 26 layered icons built in Icon Composer (Xcode) add clear appearances and give the most control; Android: adaptive icon (foreground + background layers, monochrome layer for themed icons). Test at small sizes with `test-sheet.mjs`.
- **Store screenshots**: real screens with one short benefit line each, sized per store specs (App Store: a 6.9-inch set, or 6.5-inch if none; Google Play: 2–8 per type, each side 320–3840 px, long side at most 2.3× the short per Play Console help "Add preview assets"; recheck the live pages before export). Mockup prompts for marketing art go through `image-prompts`.
- A short `DESIGN.md` addendum: platform mappings (token → code name), navigation map, decisions log.

## Rules of thumb

- One key screen approved before the flow; one screen per round after.
- Platform first, brand inside it: users know their phone better than they know your app.
- Nothing in the app the product does not do.
