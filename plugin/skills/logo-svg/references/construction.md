# SVG construction — craft rules

## File
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-labelledby="t">
  <title id="t">Brand symbol</title>
  <g id="symbol"><path fill="#111" d="…"/></g>
</svg>
```
- Integer or ≤ 2-decimal coordinates. Padding 4–8 % inside viewBox for symbols.
- `<g id="symbol">` / `<g id="wordmark">` so lockups recompose.
- Names: `<brand>-symbol-color.svg`, `-black`, `-white`, `-horizontal-color.svg`, `-stacked`, `-small`.

## Geometry
- Pick a unit (8 or 16 on 256). Snap key dimensions. Keep a written list of radii and angles; reuse them.
- Circles: `A r r 0 large sweep x y`. Quarter circle as cubic: handle = 0.5523·r.
- Béziers: anchors at extrema, handles horizontal/vertical there. Fewer anchors = smoother.
- Exact angles only; 30°/60° use (0.5, 0.866). Near-misses (44°, 88°) read as mistakes.
- Smooth corners (squircle): start curve ~1.3·s before corner, handles ~0.6·s.
- Golden-ratio construction: radii in φ sequence (… 38, 61, 100, 162) for organic proportion; golden angle 137.5° for rotational arrangements.

## Negative space / compound
- One path, `fill-rule="evenodd"` for holes; or reverse winding with nonzero.
- Design the negative shape first (the hidden arrow/letter), then build positives around it.
- Merge same-color touching shapes into one path (no hairline seams).

## Strokes → fills
- Explore with strokes; final master = filled outlines (construct offset geometry, or Inkscape `object-stroke-to-path;path-union` if available).
- Monoline that must read at 24 px: stroke ≥ 8 % of mark width.

## Type
- No `<text>` in masters. Outline real fonts (`text-outline.mjs`) then customize, or construct letters geometrically.
- Overshoot round letters, thinner horizontals, optical spacing (round–round tighter than straight–straight).

## Optical corrections
- Overshoot circles/points 1–3 % past flat edges.
- Visual center ~2–4 % above geometric center in containers.
- Triangles sit low (centroid) — nudge up.
- Reversed (white on dark) looks heavier — thin ~2–4 %.

## Organic / human imperfection (Yoko method)
- Trace a real-world artifact (coffee ring, brush stroke, torn edge) as the index; keep its irregularity at large sizes, provide a simplified small-size cut.
- Raster source → `potrace` (B&W) or `vtracer` (color) → simplify path → align to grid where it matters.

## Centering a mark (avatar, app icon, favicon, any container)
Center the DRAWN artwork, never the viewBox: a symbol drawn off-center in its canvas, or with empty margin on one side, lands off-center when you center the file.
1. Measure the painted pixels: tight bbox + center of mass (`measureArt` in `scripts/lib/svg.mjs`; `fitOptical` places it). `present.mjs`, `test-sheet.mjs` and the `avatar`/`appIcon` helpers already do this.
2. Center on the optical point = halfway between the bbox center and the center of mass. Bbox alone leaves a C looking pushed toward its opening and a hanging sign looking low (the light hanger inflates the bbox); mass alone over-corrects.
3. Size by the drawn bbox's longest side: ~60–62 % of a circle's diameter, ~56 % of an iOS icon tile, longest side ≤ 66/108 ≈ 61 % of the 108 dp Android adaptive layer (the safe zone). `scale` in `appIcon` is the share of the full-bleed square side (the whole layer), not of the visible mask.
4. No blanket nudges. A fixed "3 % left" fixed one letter B once and shifted every other mark; nudge only after looking at the render, per mark, and write down why.
5. Check: render the avatar row and the app-icon context, look at it in a circle and a rounded square, and at 24 px.

## Symbol beside the name (side lockup)
- Height: the symbol's BODY (plate, letter, main shape, not hangers, dots or antennas) ≈ 1.0–1.2 × the cap height. `lockup.mjs --ratio` sizes the whole drawn symbol, so a mark with a light appendage needs a higher ratio (the hanging sign: body = cap height at `--ratio 1.45`).
- Vertical: `lockup.mjs --align optical` (default) puts the symbol's optical point on the middle of the cap height (baseline y=0 in `text-outline.mjs` words). The cap height comes from `--cap <h>` (word units), else the `data-cap-height` attribute `text-outline.mjs` writes from the font's OS/2 `sCapHeight`, else the word's bbox middle with a printed WARN (descenders and ascenders skew it, so pass `--cap`); the script prints which method it used. For a symbol whose body has flat top and bottom edges, check that they meet the cap line and the baseline; if they miss by more than ~2 % of the cap height, adjust `--ratio` or use `--align line:<y_symbol>:<y_word>`.
- Gap: about the width of the word's first letter's stem × 2–3 (default `--gap 0.38` × word height); round letters next to the symbol need less.
- Strokes must be outlined first: `lockup.mjs` refuses stroked symbols (they would fill into blobs).
- Check: render at 700 px wide and at header size (~26 px tall) and look at the cap line and baseline with a ruler in your head; the user sees a misalignment of 2 px.

## Containers / app icons
- Rounded square radius ≈ 22 % (`rx=56` on 256). Symbol ≈ 56–62 % of container by its drawn bbox, optically centered (see Centering above).
- A rounded shape inset in the container near its corner (inner badge, frame, plate) is concentric: inner radius = container radius − inset, never the same radius as the container.

## Avoid in masters
`<text>`, `<image>`, filters, masks/clipPaths, deep transforms, > 3 colors, gradients as identity, details < 1/64 of size, editor metadata.
