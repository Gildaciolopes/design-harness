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

## Containers / app icons
- Rounded square radius ≈ 22 % (`rx=56` on 256). Symbol ≈ 60–70 % of container, optically centered.
- A rounded shape inset in the container near its corner (inner badge, frame, plate) is concentric: inner radius = container radius − inset, never the same radius as the container.

## Avoid in masters
`<text>`, `<image>`, filters, masks/clipPaths, deep transforms, > 3 colors, gradients as identity, details < 1/64 of size, editor metadata.
