---
name: color-type
description: Build a brand color and typography system with proven contrast and write it to DESIGN.md (Google design.md format) — harmony choice, golden-ratio palette formula, 60-30-10 allocation, OKLCH ramps, WCAG contrast, font pairing, type scale, spacing/radius/motion tokens. Use when the user asks for a palette, colors, cores, fonts, tipografia, type scale, design tokens, DESIGN.md, or when a logo is approved and needs its system.
---

# atelie · color-type

Read `BRAND.md` first (archetype, adjectives, "nunca é", where it lives). Scripts in `../../scripts/` relative to this skill's base dir.

## Color

1. **Pick the base** from the brief, not from taste: archetype temperature + category clichés to avoid (fintech blue only if reinvented). Ownable in category > pretty.
2. **Pick the harmony** (say why):
   - monocromática — elegante, sério; análogas — harmonia calma; complementar — atenção máxima;
   - complementar dividida — atenção suave (user's favorite: análogas + oposta);
   - triângulo / retângulo / quadrado — sistemas ricos (ilustração, produto com categorias).
   - **golden** — base H; destaque = H − 137,5° com brilho 95; claro = saturação × 0,382 e brilho 81; escuro = brilho × 0,382.
3. Generate: `node <scripts>/palette.mjs --base "#HEX" --mode golden|analogous|complementary|split|triad|tetrad|mono --name <brand> --out brand/color`
   Read the swatches PNG. Iterate base/mode until it feels like BRAND.md.
4. **Allocate 60-30-10**: 60 fundo, 30 conteúdo/superfícies, 10 destaque (CTA, foco). One accent. If everything is loud, nothing is.
5. **Contrast**: body text ≥ 4.5:1, large text/UI ≥ 3:1. Fix by moving L in OKLCH, never by guessing.
6. Logo uses ≤ 2 colors and must work in one.

Reference trios the user liked (from reels): `#5B08E8 #FDFEFF #FF167A` · `#F76600 #0730B5 #F9FAFF` · `#FF0062 #FFF000 #181818`. Purple-gradient-as-identity is on the anti-AI list; a flat saturated violet with a strong partner is fine.

## Type

- Max 2 families: display (personality, from archetype) + text (legibility). Or 1 superfamily.
- Avoid unreasoned defaults (Inter/Roboto/Arial) and the "huge serif italic on cream/black" AI look.
- Sources: Google Fonts / Fontsource (OFL — safe for logos and web), Fontshare (ITF free license — check terms). Fetch with `font-fetch.mjs`.
- Scale: modular ratio by density — 1.2 (dense UI), 1.25 (product), 1.333 (marketing), 1.5 (editorial/landing hero). Base 16 px. Line-height 1.4–1.6 text, 1.0–1.15 display. Tracking: tighten display (−1 to −3 %), loosen small caps/labels (+4–8 %).
- Test with real copy from the product, in PT-BR (accents! ç ã õ).

## Tokens → DESIGN.md

Write `DESIGN.md` following the Google design.md spec (YAML front matter tokens + prose rationale). Get the spec text with `npx -y @google/design.md@latest spec` and validate with `npx -y @google/design.md@latest lint DESIGN.md` (contrast + references). Include: colors (roles, not just hues), typography (families, scale, weights), spacing (4/8 base), radius (one family: sharp / soft / round — tie to shape language of the logo), elevation, motion (durations 150–300 ms UI, easing; springs per `apple-design`), and the 60-30-10 statement.

## Brandbook page (after kit)

One self-contained HTML page `brand/brandbook.html`: logo + versions on light/dark/brand, clear space and minimum size, palette with hex/RGB + contrast, type specimen, pattern, do/don't, application mockups (from `image-prompts` results). Model: "Duo" deliverables (see `../logo-svg/references/lessons-from-reels.md`).
