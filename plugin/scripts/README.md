# atelie scripts

Node 24 ESM helpers for the atelie design plugin. Setup: `cd plugin/scripts && npm install`.
Needs on PATH: `resvg`, `svgo`, `magick` (and `potrace` for tracing workflows). Every script has `--help`.
Exit codes: 0 ok, 1 findings/usage error, 2 crash. Paths are relative to the cwd; scripts only write inside the output dir you give.

## svg-render.mjs
`node svg-render.mjs <in.svg> [--sizes 1024,256,64,32,16] [--out dir] [--bg #fff|transparent]`
Example: `node svg-render.mjs logo.svg --sizes 512,32 --bg '#ffffff'` -> `_render/logo@512.png`, `_render/logo@32.png`

## svg-audit.mjs
`node svg-audit.mjs <in.svg> [--json]`
Example: `node svg-audit.mjs logo.svg` (exit 1 if any FAIL; WARNs do not fail)

## test-sheet.mjs
`node test-sheet.mjs <in.svg> [--out sheet.png] [--brand #hex] [--dark #111]`
Example: `node test-sheet.mjs logo.svg --brand '#d6336c'` -> `_render/logo.sheet.png` + `.sheet.svg` (needs a viewBox)

## palette.mjs
`node palette.mjs --base #hex [--mode golden|analogous|complementary|split|triad|tetrad|mono] [--out dir] [--name brand]`
Example: `node palette.mjs --base '#2f6fed' --mode triad --name acme --out brand` -> `acme.palette.json`, `.tokens.css`, `.swatches.svg/.png`

## text-outline.mjs
`node text-outline.mjs --font <file.ttf|otf|woff> --text "yoko" [--size 200] [--tracking 0] [--out out.svg]`
Example: `node text-outline.mjs --font brand/fonts/inter-700-normal.ttf --text atelie --tracking 20 --out wordmark.svg`
(No GSUB shaping/ligatures; kerning applied when the font exposes it. woff2 unsupported.)

## font-fetch.mjs
`node font-fetch.mjs <family> [--weight 400] [--style normal] [--out dir]`
Example: `node font-fetch.mjs "Space Grotesk" --weight 700` -> `brand/fonts/space-grotesk-700-normal.ttf` (prints license)

## kit-export.mjs
`node kit-export.mjs <logo.svg> [--out brand/kit] [--name brand]`
Example: `node kit-export.mjs logo.svg --name acme` -> min/mono SVGs, `png/` (512, 1024), `favicon/` (ico, apple-touch, icon-192/512)

## hooks/svg-postwrite.mjs
PostToolUse hook (stdin = hook JSON). Audits + renders (512, 32) any written `.svg` into `_render/` and returns `additionalContext`. Never fails the tool.
Example: `echo '{"tool_input":{"file_path":"/abs/logo.svg"}}' | node hooks/svg-postwrite.mjs`

## fixtures/
`symbol-clean.svg` (gradient, clean), `wordmark-text.svg` (live text + raster + external href: FAIL), `icon-stroke.svg` (strokes, transform, precision).
Shared code: `lib/cli.mjs`, `lib/svg.mjs` (mono, id prefixing, bbox, resvg), `lib/audit.mjs`.
