---
name: color-type
description: Build a brand color and typography system with proven contrast and write it to DESIGN.md (Google design.md format) — harmony choice, golden-ratio palette formula, 60-30-10 allocation, OKLCH ramps, WCAG contrast, font pairing, type scale, spacing/radius/motion tokens. Use when the user asks for a palette, colors, cores, fonts, tipografia, type scale, design tokens, DESIGN.md, or when a logo is approved and needs its system.
---

# atelie · color-type

Read `BRAND.md` first (archetype, adjectives, "never is", where it lives). Scripts in `../../scripts/` relative to this skill's base dir.

## Color

1. **Pick the base** from the brief, not from taste: archetype temperature + category clichés to avoid (fintech blue only if reinvented). Ownable in category > pretty.
   - **The user picks the hue, you do not.** Before writing DESIGN.md, ask in plain words which colors they like or dislike for this product, then show 2–3 bases rendered **on the product itself** (a real app screen or page section, light and dark), not only swatches, and let them choose. Ownable-in-category is your argument, not your decision: a hue the owner dislikes fails, however distinctive. One owner's dislike is a preference for that project, never a rule: no hue is banned by the harness, and a hue the user asks for is made to work, not argued away.
   - Role matters more than hue. Warm signal colors (orange, red, yellow) filling every button and check of an everyday utility app (lists, finance, health, tasks) can read as alarm or discount; when the user wants one, keep the hue and adjust tone (deeper or softer), role (main action only, or accent over a calm base) and contrast (dark text on light orange/yellow, or a darker shade under white text) until it reads well. Show that on the product too.
2. **Pick the harmony** (say why):
   - monochromatic — elegant, serious; analogous — calm harmony; complementary — maximum attention;
   - split complementary — soft attention (user's favorite: analogous + opposite);
   - triad / rectangle / square — rich systems (illustration, product with categories).
   - **golden** — base H; accent = H − 137.5° with brightness 95; light = saturation × 0.382 and brightness 81; dark = brightness × 0.382.
3. Generate: `node <scripts>/palette.mjs --base "#HEX" --mode golden|analogous|complementary|split|triad|tetrad|mono --name <brand> --out brand/color`
   Output also includes a generated dark scheme (`dark-*` tokens with WCAG ratios, own palette tinted toward the hue, not an inversion): review it on the product before adopting; `--no-dark` skips it.
   Read the swatches PNG. Iterate base/mode until it feels like BRAND.md.
4. **Allocate 60-30-10**: 60 background, 30 content/surfaces, 10 accent (CTA, focus). One accent. If everything is loud, nothing is.
   - Brand "ink + one signal color" (Bate Nota: ink #191A1C + yellow #FFC72C): `--scheme ink-accent --ink "#191A1C"` → 60 surface / 30 ink / 10 signal. Override anything with `--roles "60=surface,30=dark,10=primary"`.
   - Brand color ≠ status color. "ok" = green, "attention/error" = clay/brick; the brand color never means success or failure.
5. **Contrast**: body text ≥ 4.5:1, large text/UI ≥ 3:1. Fix by moving L in OKLCH, never by guessing.
6. Logo uses ≤ 2 colors and must work in one.

Reference trios the user liked (from reels): `#5B08E8 #FDFEFF #FF167A` · `#F76600 #0730B5 #F9FAFF` · `#FF0062 #FFF000 #181818`. Purple-gradient-as-identity is on the anti-AI list; a flat saturated violet with a strong partner is fine.

## Type

- Max 2 families: display (personality, from archetype) + text (legibility). Or 1 superfamily.
- Avoid unreasoned defaults (Inter/Roboto/Arial) and the "huge serif italic on cream/black" AI look.
- Sources: Google Fonts / Fontsource (OFL — safe for logos and web), Fontshare (ITF free license — check terms). Fetch with `font-fetch.mjs`.
- Scale: modular ratio by density — 1.2 (dense UI), 1.25 (product), 1.333 (marketing), 1.5 (editorial/landing hero). Base 16 px. Line-height 1.4–1.6 text, 1.0–1.15 display. Tracking: tighten display (−1 to −3 %), loosen small caps/labels (+4–8 %).
- Test with real copy from the product, in the user's language (check that diacritics render, e.g. PT-BR ç ã õ).

## Tokens → DESIGN.md

Write `DESIGN.md` following the Google design.md spec (YAML front matter tokens + prose rationale). Lint gotchas seen in practice: a color named `primary` is required; `fontSize` must be a plain dimension (no `clamp()`; put the mobile size in a comment/prose); component sub-tokens are only `backgroundColor, textColor, typography, rounded, padding, size, height, width` (borders, shadows, focus rings go in prose); no `elevation` refs from components; `transparent` backgrounds trigger a false contrast warning (use the canvas color). Get the spec text with `npx -y @google/design.md@latest spec` and validate with `npx -y @google/design.md@latest lint DESIGN.md` (contrast + references). Include: colors (roles, not just hues), typography (families, scale, weights), spacing (4/8 base), radius (one family: sharp / soft / round — tie to shape language of the logo; nested radii per the rule below), elevation, motion (durations 150–300 ms UI, easing; springs per `apple-design`), and the 60-30-10 statement.

### Nested radii (concentric corners)

A rounded element inside a rounded container, near its corner (button or image in a card, card in a sheet), must share the corner's center, or the gap visibly changes along the curve. Choose the outer radius as the token; derive the inner one:

- `r_inner = max(0, r_outer − gap)`, where gap = the container's padding + its border width (not sibling gap, shadow, ring or outline). With unequal padding on the two axes, use the smaller one. In CSS, tie them: `border-radius: max(0px, calc(var(--r-card) - var(--pad-card)))`.
- If `r_inner` comes out under ~4 px, first reduce the padding. Raising the outer radius instead (`r_outer = r_inner + gap`) is valid geometry, but check it in a render: on a small card a doubled radius (16 → 32) reads as a bubble, the generic soft look of `../studio/references/anti-ai-look.md`.
- Exempt: pills and circles (`999px` on both already lands concentric), elements far from the parent's corner, and gaps over ~24 px (the two curves are no longer read together).
- The formula is exact for circular arcs. For continuous ("squircle") corners, e.g. CSS `corner-shape: squircle` or SwiftUI `.continuous`, it is only an approximation: check the render.
- How to write it per platform (SwiftUI `ConcentricRectangle` on iOS 26+, UIKit, CSS/Tailwind, React Native, Flutter, Compose), how to measure the gap, multi-level nesting and the report format: `references/nested-radii.md`. Apps and web follow the same rule.
- Test: for every nested pair with gap ≤ 24 px, `r_outer − r_inner` is within ±1 px of the gap, and no inner radius is negative.

## Brandbook page (after kit)

One self-contained HTML page `brand/brandbook.html`: logo + versions on light/dark/brand, clear space and minimum size, palette with hex/RGB + contrast, type specimen, pattern, do/don't, application mockups (from `image-prompts` results). Model: "Duo" deliverables (see `../logo-svg/references/lessons-from-reels.md`).
