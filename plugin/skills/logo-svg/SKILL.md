---
name: logo-svg
description: Design logos as hand-written SVG code with a render-look-critique loop — concepts from the BRAND.md semiotic table, construction on a grid, optical refinement, small-size/mono/reversed tests, lockups, and kit export. Use when the user asks for a logo, symbol, isotipo, logotipo, imagotipo, isologo, monogram, wordmark, app icon, favicon, logo redesign, or logo critique. Requires BRAND.md (run brand-strategy first if missing).
---

# atelie · logo-svg

A logo identifies, it doesn't explain. One idea, built with craft, proven at 16 px and in one color.

If the `logo-design` skill (kaankiziltug) is installed, use its references and scripts for depth (mark types, visual techniques, presentation boards, 1,400-logo library via `search_library.py`). This skill adds the atelie layer: brief from BRAND.md, semiotics, anti-AI checks, our resvg scripts and the art-director loop. Scripts below live in `../../scripts/` relative to this skill's base dir.

## Stage 0 — Load context
Read `BRAND.md` (stop if missing), `brand/refs/*` images, and `../studio/references/anti-ai-look.md`.
If the user asks for a technique seen in a reel or "pro designer" post (e.g. the brand word warped into the mascot's silhouette), read `references/lessons-from-reels.md` first and say its verdict up front, before asking for the brief: a whole-word envelope warp usually fails the caption-free 16/32 px mono legibility test, reads as the animal before the word and is a literal sign. Offer it only as a tested option (1–2 letters, drawn paths, constant stroke) next to stronger routes, never as the lead concept by default.

## Stage 1 — Diverge (text only, cheap)
Write **8–12 one-sentence concepts**, each tagged with: route (icon/index/symbol), sign type (logotipo/isotipo/imagotipo/isologo), technique (negative space, letterform, monoline, modular grid, cut/split, overlap, custom lettering, stencil, ligature, trace of a real object…). Rules:
- At least 3 different sign types or techniques across the list.
- Kill anything a competitor could also say; kill clip-art literalism (tooth for a dentist, burger for a burger shop) unless the twist is the point.
- Mark 3 as recommended (strongest and most different) with one honest risk each.
- Kill any concept whose meaning needs more than one plain sentence, or that depends on a metaphor the user hasn't approved (see brand-strategy §1b).
**Checkpoint:** keep the text list for yourself. Quickly build the 4–6 strongest as rough SVGs and show them with `present.mjs` (big, WhatsApp avatar, small sizes, header, dark, brand color). Recommend one, ask for a number, wait. Non-designers choose by seeing, not by reading.

## Stage 2 — Build (black on white first)
For each chosen concept:
1. Describe construction in words: canvas `viewBox="0 0 256 256"` (symbols) or height 256 for lockups, grid unit (8 or 16), primitives, radii list, exact angles (0/15/30/45/60/90).
2. Write SVG to `brand/logo/<concept>-v1.svg` — fills not strokes, arcs for circular geometry, few anchors, `fill-rule="evenodd"` for counters/negative space, no `<text>` in anything called final, no filters/gradients/masks.
3. Wordmarks: get the real font (`font-fetch.mjs "<Family>" --weight 700`), outline with `text-outline.mjs`, then customize letters as paths (cut a terminal, fuse a ligature, swap a counter) — the ownable detail. Respect font license (OFL/ITF ok for logos; check).
4. Save each iteration as a new version; never overwrite.

The PostToolUse hook renders `_render/<name>@512.png` and `@32.png` and audits on every SVG write. **Read the PNGs.** Drawing SVG is drawing blind until you look.

## Stage 3 — Refine loop (≥ 2 rounds)
Run per concept:
```bash
node <scripts>/svg-audit.mjs brand/logo/a-v2.svg
node <scripts>/test-sheet.mjs brand/logo/a-v2.svg --brand "#HEX" --out brand/logo/_render/a-v2-sheet.png
```
Read the sheet. Then dispatch the **art-director** agent (adversarial critique on the rendered PNGs, not the code). Fix what it flags. Checks:
- Reads at 16–24 px; gaps/strokes ≥ ~1/48 of the mark; nothing closes up.
- One color works; reversed works (thin the white version slightly if it blooms).
- Optical: round/pointed forms overshoot 1–3 %; visual center slightly above geometric center; horizontals thinner than verticals; no bone effect on rounded joins; junctions clean.
- Letter test: every modified letter still reads instantly.
- Mirror/rotate 180°: no unintended shapes or meanings.
- Familiarity test: if it feels familiar and isn't yours, it's someone else's.
- Centering and alignment: the mark looks centered in the avatar circle and app-icon tile (measured, optical, no blanket nudge); in the side lockup the body meets the cap line and baseline.
- Anti-AI list: zero unjustified hits.

## Stage 4 — Present (checkpoint)
Show the 3 sheets (greyscale first — color triggers taste debates), one line idea + why it fits BRAND.md, recommendation, risk. Offer the kit. Wait.

## Stage 5 — System & kit (after approval)
1. Final geometry, small-size cut (`*-small.svg` simplified for ≤ 32 px), reversed version.
2. Lockups with `lockup.mjs` (layered paths, no booleans — booleans on font outlines create holes/streaks):
   - `--mode side`: symbol beside the name (safe default). Alignment is optical by default (symbol's optical point on the cap-height middle; cap height from `--cap`, else the `data-cap-height` that `text-outline.mjs` writes, else a bbox-middle fallback with a WARN, and the method used is printed); size the body to 1.0–1.2× the cap height with `--ratio`, then look. Rules: `references/construction.md` § Symbol beside the name. Centering in avatars and icons: § Centering a mark.
   - `--mode inline`: **symbol replaces the first letter** when the symbol is a letter (Bate Nota: the B symbol, 1.3× cap height, + "ate Nota"). Avoids repeating the letter; check height/weight match.
   - `--mode stacked`: symbol above the name.
   Spacing in units of a logo element (e.g. height of the "a"). Cuts/shifts through letters via `svg-bool.mjs cut` only if the user validated the idea.
3. Color via `color-type` skill (logo uses ≤ 2 colors).
4. `node <scripts>/kit-export.mjs brand/logo/final-symbol.svg --name <brand> --out brand/kit`
5. Pattern derived from the symbol (repeat, crop, scale) and brandbook page (see `color-type` + `templates/`).
6. Update BRAND.md decisions log and "Chosen direction".

## Honesty
- Can't guarantee trademark clearance; recommend INPI/WIPO search + reverse image search.
- Say if you couldn't render or didn't run a test.
- Library/reference logos are for study, never tracing.

## References
- `references/construction.md` — SVG recipes and craft rules.
- `references/lessons-from-reels.md` — Yoko Coffee process, Sarjoey redesign patterns, Duo identity deliverables, Kimura semiotics.
- `../studio/references/case-bate-nota.md` — first real project: what worked, what cost rounds.
