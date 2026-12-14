# Research: SVG, logo and brand tooling (2026-12-12)
[V] = seen in search · [K] = prior knowledge, verify before adopting

## AI → SVG
- OmniSVG [V] github.com/OmniSVG/OmniSVG — VLM, GPU, Apache-2.0 (dataset NC). Of little use locally on a Mac.
- StarVector [V] github.com/joanrod/star-vector — img/text→SVG, GPU.
- LLM4SVG [V] arXiv 2412.11102 · Chat2SVG [V] arXiv 2411.16602 — useful idea: an LLM assembles a template of primitives → refines it.
- Recraft MCP [V] https://mcp.recraft.ai/mcp — native vector generation, vectorization; paid, OAuth.
- Conclusion: Claude writing SVG directly + a render→look→iterate loop is best for logos. Techniques: fixed viewBox (0 0 512 512), grid, primitives, golden/concentric circles, booleans, flat fills, no stroke in the final, test at 16px + mono.

## Local toolchain (macOS)
- resvg (`brew install resvg` / `@resvg/resvg-js`) — deterministic SVG→PNG for self-checking.
- svgo (`npm i -g svgo`, keep viewBox).
- potrace (B&W) · vtracer (`pip install vtracer`, color) — vectorize an approved raster concept.
- opentype.js / fontTools — text→outlines for wordmarks.
- paper.js(+paper-jsdom) / svg-path-commander / @flatten-js/core / Inkscape CLI — booleans.
- ImageMagick / sharp — favicons, sizes.

## Image models (low confidence, check docs)
Ideogram (text/typography) · Recraft (vector) · Nano Banana/Gemini (exploration, multi-turn editing) · GPT Image (precise editing, mockups with attached logo) · FLUX.2 · Midjourney (moodboard).
Prompt template: subject, style, medium, composition, hex palette, text in quotes, negative constraints, aspect ratio; logo: "flat vector, white background, no gradient"; mockup: "use the attached logo unchanged".

## Color & type
culori (OKLCH, wcagContrast, clampChroma) · @adobe/leonardo-contrast-colors · apca-w3 / wcag-contrast · Fontsource (@fontsource/*), google/fonts (OFL), Fontshare (ITF license) · modular scale 1.2/1.25/1.333/1.5.

## Brand process
Wheeler "Designing Brand Identity" (research→strategy→identity→touchpoints→management) · Neumeier "The Brand Gap" · Mark & Pearson archetypes · Peirce icon/index/symbol · types logotipo/isotipo/imagotipo/isologo (EN: wordmark, brandmark, combination mark, emblem) · brandbook: history, mission/values/voice, logo + clear space + minimum size + prohibited uses, color (hex/RGB/CMYK/Pantone), typography, imagery, iconography, layout, applications. Flow: brief → moodboard → 3 concepts → refinement → mono/color/small tests → guidelines.

## Products to imitate
Looka (quiz → variations → kit + mockups) · Brandmark (editable vector, variants) · Khroma · Coolors (lock + contrast).

## Minimal pipeline
brew install resvg potrace imagemagick · npm i -g svgo · npm i culori paper paper-jsdom opentype.js @resvg/resvg-js · pip install fonttools vtracer
1 author SVG → 2 svgo → 3 resvg 1024/64/16 + mono → 4 Claude reads PNG, critiques, 2-3 rounds → 5 kit (SVG color/mono/negative, PNGs, favicons, palette.json/CSS vars + contrast table, fonts, brand.md, prompts/*.md).
