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
   - Several stacks for one product (e.g. native iOS + native Android): one design for all. Comp the directions once as stack-neutral HTML (§3), keep shared behavior in one spec with shared test fixtures, then port the approved screen per stack with that stack's idioms (§4).
   - Toolchain before the first build: Xcode and a booted simulator (`xcrun simctl list devices available`); for Android a JDK the project's Gradle supports (check the AGP release notes for the JDKs it supports; the JDK bundled with a recent Android Studio may be newer than that and fail), `ANDROID_HOME`, an emulator image. Say what is missing instead of designing blind.
4. Inventory existing screens (screenshots, Figma links, the running app). Evidence, not decision: ask what stays.
5. Real content: real names, real numbers, real empty states. No lorem ipsum, no fake stats.

## 2. Tokens → platform code

DESIGN.md is the source; write the theme once, in the project's own idiom, and use only tokens in screens:

| Stack | Where tokens go |
|---|---|
| SwiftUI / UIKit | Color sets in the asset catalog (light + dark appearances), a `Theme` with spacing/radius constants, text styles mapped to Dynamic Type (SwiftUI: `.font(.body)`, or `Font.custom(_:size:relativeTo:)` for brand fonts; UIKit: `UIFontMetrics(forTextStyle:).scaledFont(for:)` with `adjustsFontForContentSizeCategory = true`) |
| Compose | `MaterialTheme` (`ColorScheme` light/dark from the palette, `Typography`, `Shapes`), spacing in a `CompositionLocal` or object |
| React Native / Expo | one `theme.ts` (colors per scheme via `useColorScheme`, spacing, radius, type scale), consumed by a styled wrapper or `StyleSheet` |
| Flutter | `ThemeData` + `ColorScheme` (light/dark), `TextTheme`, `ThemeExtension` for brand-only tokens. as of the Corredor test (Dec 2026) newer Flutter SDKs flagged `package:flutter/material.dart` as deprecated in favour of `material_ui`: check `flutter analyze` and the changelog for the installed SDK |

- Keep the semantic roles from DESIGN.md (`primary`, `surface`, `on-surface`…), never raw hex in screens.
- Dark mode is a second palette, not an inverted one. `palette.mjs` builds the light roles and ramps; derive the dark roles from the ramps (canvas ≈ neutral 950, surface one step up, text ≈ neutral 50–100, brand color lifted in OKLCH lightness until it passes on the dark canvas), compute every pair's WCAG contrast, add a `dark-surface-raised` one step above `dark-surface` for rows inside sheets and dialogs (a dark sheet the same tone as the canvas disappears behind its dim), write them as `dark-*` tokens with the ratios in comments, then `npx -y @google/design.md@latest lint DESIGN.md`.
- Brand fonts must scale with the system text size: register them for Dynamic Type (iOS) and use `sp` (Android) / `allowFontScaling` (RN, default on) / `textScaler` (Flutter).
- Nested radii follow `../color-type/SKILL.md` § Nested radii, written per platform with `../color-type/references/nested-radii.md`.

## 3. Three directions, one key screen

Pick the screen that carries the product (usually home or the core action, not the login). Build 3 directions of that one screen with real content:

- **Usable first.** All 3 start from the platform's own pattern for the task (a list app starts from Reminders / Google Keep / Google Tasks rows; a finance app from Wallet-style rows) and differ in *task structure*: where adding lives, how done items leave, what is in thumb reach, what the summary shows. Never let a brand metaphor become the layout or the controls (Corredor 2026-12: aisle-sign plates, a receipt layout and a one-aisle-at-a-time flow were all rejected as hard to use, understand and read). The brand lives in the app icon, the title face, one main color, empty states and motion. Usable first does not mean plain: each direction must also look finished and attractive (grouping on surfaces, spacing rhythm, one icon style, a title with presence); the owner picks on looks as much as on use, so never recommend on UX scores alone.
- Readability floor on every comp: body ≥ 17 pt iOS / 16 sp Android, secondary ≥ 15 pt / 14 sp, sentence case for labels (no ALL-CAPS display type on content), secondary text ≥ 4.5:1, nothing decorative between a name and its value.
- Five-second test per direction before showing: from the PNG alone, write what the screen is for, how to add, how to mark done, what happens after. Any answer that needs explaining sends the direction back.
- Each differs in structure and idea, not in color swap; each has a one-line principle ("the list IS the product: big type, no cards").
- Fastest faithful comp: SwiftUI `#Preview` / Compose `@Preview` / Expo screen when the project runs; otherwise a 390×844 HTML comp per direction rendered with `page-shot.mjs` (mobile shot), clearly labeled as a comp.
- Render light and dark (HTML comps: same file with a dark class, shot at 390×844 @2x). Show the three side by side with `present.mjs` using `"contexts": ["screens"]` and each option's `screens` list (light + dark PNGs), `open` it, recommend one, ask for a number.
- Run the art-director agent on the PNGs before showing (it answers the task questions and scores legibility, familiarity and reach for app screens).

Checkpoint: user picks a number. Loop on this screen until approved, then build the rest of the flow one screen per round.

### Accessibility contract (required before building any screen)

Every screen spec carries an "Accessibility contract" table, one row per element: **element | role | label (placeholders like `{name}`) | hint/value | targets | notes** (hidden until revealed, etc.). One row per separately tappable target. Rules:

- Same label text on every stack (SwiftUI, Compose, Flutter, Expo); the spec decides the words, not each stack.
- One accessibility element per tap target: a row with a check and an open action is two elements, never merged into one.
- Icons never leak into labels (no "add, Nova lista"); decorative icons are hidden from the reader.
- A dialog/confirm button has a label distinct from the control that opened it.
- Off-screen or unrevealed actions (swipe actions, collapsed content) are hidden from the reader on both platforms until revealed.
- Labels are single-line (no `\n`) so UI tests can match them; language = the app's UI language.
- The Maestro flows and the screen-reader QA gate (§ 6) use this table. Example and per-stack how-to: `references/a11y-contract.md`.

## 4. Platform conventions (follow them, then express the brand inside them)

- **Navigation**: tab bar (iOS) / navigation bar (Android) for the few top-level destinations: Material says 3–5; Apple gives no number but says fewer is easier and to avoid the overflow "More" tab; stack navigation inside; sheets for focused sub-tasks. Do not invent a custom bottom bar that breaks back gestures, the home indicator or accessibility.
- **Safe areas / edge-to-edge**: content draws behind the status and navigation bars, controls stay inside the safe area (iOS `safeAreaInset`, Android `WindowInsets`, RN `react-native-safe-area-context`, Flutter `SafeArea`). Android 15 with `targetSdk` 35 forces edge-to-edge; with `targetSdk` 36 on Android 16 the opt-out is gone.
- **Touch targets**: 44×44 pt (iOS default; HIG floor 28×28) / 48×48 dp (Android), even when the visible icon is smaller.
- **Text size**: layouts survive the largest accessibility text sizes (iOS accessibility sizes AX1–AX5, Apple asks for at least 200% where possible; Android 14+ font scale up to 200%, nonlinear): text wraps, rows grow, nothing truncates important content, horizontal stacks fall back to vertical.
- **System materials**: on iOS 26 the standard bars, tab bars and sheets already use Liquid Glass; keep glass for the controls layer floating over content, never on the content itself, and do not paint custom backgrounds on bars. Do not fake glass with blur on older targets or on Android. (Sources: Apple "Adopting Liquid Glass" and HIG Materials.)
- **Controls that look good**: steppers as round 44–48 pt buttons on a soft tint with a large number between them (not a tiny inline − 12 +); option sets as equal-width chips ≥ 36 pt tall, selected = filled main color; in a sheet, one full-width primary button at the bottom (thumb reach), destructive as an icon or text button beside or below it, never a full-width red block; a close (×) in a 36 pt circle. Icons inside an icon button are sized explicitly (18–24 pt), never left to fill the button. Avoid Settings-style label/value rows for an editor people use daily: group fields in rounded cards with a small label above each.
- **Platform idioms over sameness** for system chrome: back, share, more, close, toolbar actions stay SF Symbols on iOS and Material Symbols on Android; platform date/time pickers, share sheets, haptics.
- **Content icons are the same on every stack** (categories, item types, empty states, feature tiles: anything that carries meaning the user learns). Use **one icon library** before drawing anything: pick one with a maintained package on every target stack (check each registry for license and last release; e.g. Lucide: `lucide-react-native`, `lucide_icons_flutter`, a Swift port, and its `lucide-static` SVGs for Compose vector drawables). If a stack's package is missing or stale, import that library's own SVGs (asset catalog / vector drawables) rather than mixing art versions. Draw custom SVG icons only for glyphs no library has. Write the decision and a meaning → glyph table into the spec (`design/specs/icons.md`) and check parity with a side-by-side crop of all stacks.
- **Motion**: springs and interruptible transitions per `apple-design`; respect reduce-motion (iOS) / remove-animations (Android) settings.

## 5. App anti-AI-look

On top of `anti-ai-look.md`, an app screen fails review when it has:

- A 3-slide onboarding carousel with gradient blobs and generic claims before the user sees the product. Prefer the product itself, with a single sentence.
- Everything in a card: same radius, same shadow, same padding, stacked. Lists, sections and plain type are allowed.
- A dashboard of fake stats and progress rings that the product does not actually compute.
- Purple-to-blue gradients, glassmorphism on content, emoji as icons, a mascot added because "apps have one".
- The brand only as an accent color on a default template *and* nothing else of the brand anywhere (icon, title face, empty states, motion). A signature element is welcome only where it costs nothing in legibility or familiarity; for utility apps, a plain native list with the brand in the icon and title beats a branded layout that people must learn.
- Custom controls that look nice and break platform behavior (back swipe, Dynamic Type, VoiceOver/TalkBack).

## 6. QA gates (every round)

Before the first run of a stack, read `references/stack-notes.md` (accessibility-size bars, icon checks, driving states without taps, per-stack traps).

- Screenshots from the simulator/emulator, then `Read` the PNGs: iOS `xcrun simctl io booted screenshot shot.png`; Android `adb exec-out screencap -p > shot.png`; Expo/RN also runs on these; previews count when the app does not run yet.
- Light and dark; largest accessibility text size; smallest supported device (e.g. iPhone SE width) and a large one.
- Screen reader: every control has a label (`accessibilityLabel`, `contentDescription`, `Semantics`); order makes sense.
- Screen-reader pass on each stack: labels, targets and hidden elements match the Accessibility contract table exactly (same text on every stack, one element per tap target).
- Contrast from DESIGN.md is proven; no off-token colors. Touch targets measured, not guessed.
- Nested radii: for each card/button/image pair near a corner with gap ≤ 24, `r_inner = max(0, r_outer − gap)` (±1), gap = padding + border; exemptions per `../color-type/SKILL.md` § Nested radii.
- **Interaction gate**: any swipe, long-press, undo, drag, prompt or multi-step flow must be exercised by Maestro flows (from `templates/maestro/`) on every target stack, iOS simulator and Android emulator. Screenshots alone do not count for interactions. Agree the accessibility-label contract in the screen spec first; traps in `references/stack-notes.md` § Interaction QA with Maestro. Put a flow × stack × platform pass/fail table in the delivery report.
- Project checks: build, typecheck, tests. Fix before showing.
- Several stacks: after capturing `<shots>/<stack>/<screen>-<variant>.png`, build the comparison grid with `present.mjs --stacks <shots> [--comps <dir>]` (missing cells are flagged) instead of assembling it by hand.

## 7. Delivery

- **App icon** from the approved symbol: `logo-svg` § kit and `kit-export.mjs` (rounded-square construction in `../logo-svg/references/construction.md`). iOS: 1024×1024 master; dark and tinted appearances since iOS 18; on iOS 26 layered icons built in Icon Composer (Xcode) add clear appearances and give the most control; Android: adaptive icon (foreground + background layers, monochrome layer for themed icons). Test at small sizes with `test-sheet.mjs`.
- **Store screenshots**: real screens with one short benefit line each, sized per store specs (App Store: a 6.9-inch set, or 6.5-inch if none; Google Play: 2–8 per type, each side 320–3840 px, long side at most 2.3× the short per Play Console help "Add preview assets"; recheck the live pages before export). Mockup prompts for marketing art go through `image-prompts`.
- **Maestro flows folder** (`shared/maestro/`, from `templates/maestro/`) plus the pass/fail table and `design/shots/maestro/` screenshots.
- A short `DESIGN.md` addendum: platform mappings (token → code name), navigation map, decisions log.

## Rules of thumb

- One key screen approved before the flow; one screen per round after.
- Platform first, brand inside it: users know their phone better than they know your app.
- Nothing in the app the product does not do.
- Several stacks, several agents: split the writing, not the building. Agents may write code for different stacks in parallel, but run **one heavy build at a time** (Xcode, Gradle, Flutter, Expo prebuild), queued by the lead; parallel builds on one machine pushed load to ~100 and froze the emulator in the Corredor test. Each agent gets its own device (simulator UDID / emulator serial) and unique scratch and log paths. Check free disk first (`df -h`; an emulator needs ~7.4 GB).
