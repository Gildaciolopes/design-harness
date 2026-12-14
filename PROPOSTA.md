# Design Harness — Proposal (architecture, draft v0)

Goal: a personal harness in Claude Code, specialized in **visual identity, SVG logos, landing pages/sites and motion**, with a designer's taste and an anti "AI look" stance. Raster images are left to external models (GPT Image, Ideogram, Nano Banana, Midjourney); the harness **writes the prompts**.

## 1. Format: Claude Code plugin (not a single skill, not an app)

| Option | Pro | Con | Verdict |
|---|---|---|---|
| 1 skill | simple | domain too large → bloated context, no scripts/hooks/roles | ✗ |
| set of loose skills | modular | no hooks, agents, or joint versioning | ~ |
| **plugin** (skills + agents + commands + hooks + scripts, own git repo, local marketplace) | modular, versioned, automatic hooks, roles with the right model, installs in any project | a bit more structure | **✓** |
| full app (own UI) | visual | reimplements what Claude Code already does | later, only if something is missing |

Visual output (brandbook, concept gallery) = an HTML page / Artifact generated per project, not an app.

## 2. Don't reinvent — dependencies

Install/use as they are:
- **impeccable** (web/UI: critique, audit, polish, detector of 63 anti-patterns).
- **apple-design** (Emil Kowalski): interaction feel.
- **LottieFiles motion-design-skill** + **remotion-dev/skills**: motion and video.
- **google design.md**: token format + `lint` (WCAG contrast).
- **web-design-guidelines** (already installed): final review.

Study/vendor ideas from: **logo-design-skill** (reference structure, test scripts and brandbook template), taste-skill (dials, anti-slop list), canvas-design (philosophy before artifact), reanimate/motionmaxxing (frame-diff gates).

Our differentiator = what none of them covers together: **strategy → semiotics → SVG logo with a visual loop → color/type system → kit → image-model prompts → coherent site/motion**, with your taste (references from the reels).

## 3. Layers

```
design-harness/  (plugin)
├─ skills/
│  ├─ brand-strategy/     interview, archetype, competitors, icon/index/symbol table → BRAND.md
│  ├─ logo-svg/           sign type (logotipo/isotipo/imagotipo/isologo), 8-12 concepts → 3 SVGs on a grid,
│  │                      render→critique loop, 16px/mono/negative tests, lockups, optical adjustment
│  ├─ color-type/         60-30-10, harmonies, golden ratio, OKLCH, contrast, font pairs → DESIGN.md
│  ├─ brand-kit/          variants, favicons, pattern derived from the symbol, HTML brandbook ("Duo" style)
│  ├─ image-prompts/      per-model prompts (GPT Image, Ideogram, Nano Banana, MJ, Recraft): moodboard,
│  │                      mockups with "use the attached logo unchanged", illustration, product photo
│  ├─ web-landing/        anti-AI rules, microinteractions, peak-end, stepped forms, effects catalog,
│  │                      Liquid Glass; delegates critique/audit to impeccable
│  └─ motion/             principles + Remotion (logo reveal, Apple-style commercial, reels)
├─ agents/                roles (model per your CLAUDE.md)
│  ├─ brand-strategist    (sonnet) brief and strategy
│  ├─ art-director        (opus/agy) adversarial critic: looks at the rendered PNG, scores it and sends it back
│  ├─ svg-craftsman       (sonnet) builds/adjusts SVG
│  ├─ web-builder         (sonnet) implements the landing page
│  └─ motion-director     (sonnet) storyboard + Remotion
├─ commands/              /brand-new  /logo  /palette  /kit  /prompts  /landing  /motion  /critique
├─ hooks/                 PostToolUse on *.svg → PNG render + automatic audit; on UI → impeccable detect
├─ scripts/               svg-render (resvg) · svg-audit · test-sheet (16/32/64, mono, negative, on photo)
│                         palette (culori: golden ratio, harmonies, contrast) · text-outline (opentype.js) · kit-export
└─ references/            reels (already saved), research, consolidated anti-patterns, effects catalog,
                          gallery of good/bad logos, per-image-model guides
```

Per-project contract (every skill reads it first): `BRAND.md` (strategy, voice, semiotics, decisions) + `DESIGN.md` (tokens in the Google spec) + `brand/` (SVGs, PNGs, kit, prompts).

## 4. Typical flow (new identity)
1. `/brand-new` → short interview → BRAND.md (+ moodboard prompts for you to run in GPT/MJ).
2. You paste back the images you liked (optional) → they become references.
3. `/logo` → 8-12 concepts in text (with the semiotic table) → you pick 3 → SVG → render/art-director loop → test sheet.
4. `/palette` + type → DESIGN.md with validated contrast.
5. `/kit` → variants, favicons, pattern, HTML brandbook.
6. `/prompts mockups` → prompts to apply the logo on a cup, card, storefront, app…
7. `/landing` / `/motion` using the same DESIGN.md.

## 5. Phases
- **MVP (phase 1)**: brand-strategy, logo-svg, color-type, image-prompts + scripts (render/audit/test-sheet/palette) + SVG hook. → already delivers a complete identity.
- **Phase 2**: brand-kit + HTML brandbook + art-director agent.
- **Phase 3**: web-landing wrapping impeccable + effects catalog.
- **Phase 4**: motion (Remotion: logo reveal, commercial).

## 6. Local toolchain (still to install)
`brew install resvg potrace imagemagick` · `npm i -g svgo` · in the plugin: `culori opentype.js @resvg/resvg-js paper` · `pip install fonttools vtracer`.
Currently on the machine: node 24, bun, pnpm, python3, ffmpeg — no SVG tools yet.

## 7. Images
Agreed: raster generation stays outside (better quality, no API cost in the harness). The harness generates per-model prompts plus a checklist of what to check in the image. Optional later: the Figma MCP (`generate_image`, `generate_vector_illustration`) and Canva MCP (`generate-image`) already connected in this session — they can be tested without leaving Claude.

---
## Decisions (2026-12-12)
- Format: **plugin `atelie`** (provisional name) + local marketplace `atelie-local` in this repo.
- Installed (audited, see references/research/installed.md): impeccable plugin; skills apple-design, animate, review-animations, improve-animations, emil-design-eng, motion-design, remotion-best-practices; toolchain resvg, svgo, potrace, imagemagick.
- Not installed: taste-skill (Stop hook; ideas only). `logo-design` (kaankiziltug) installed in ~/.claude/skills; `logo-svg` uses it when present.
- MVP built: skills studio (router), brand-strategy, logo-svg, color-type, image-prompts; art-director agent; node scripts (render, audit, test-sheet, palette, text-outline, font-fetch, kit-export); PostToolUse hook that renders+audits every .svg written.
- Next: end-to-end test on a real brand; phase 2 (HTML brandbook, pattern), phase 3 web, phase 4 motion.
