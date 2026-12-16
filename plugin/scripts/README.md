# atelie scripts

Node 24 ESM helpers for the atelie design plugin. Setup: `cd plugin/scripts && npm install`.
Needs on PATH: `resvg`, `svgo`, `magick` (and `potrace` for tracing workflows). Every script has `--help`.
Exit codes: 0 ok, 1 findings/usage error, 2 crash. Paths are relative to the cwd; scripts only write inside the output dir you give.

## svg-render.mjs
`node svg-render.mjs <in.svg> [--sizes 1024,256,64,32,16] [--out dir] [--bg #fff|transparent]`
Example: `node svg-render.mjs logo.svg --sizes 512,32 --bg '#ffffff'` -> `_render/logo@512.png`, `_render/logo@32.png`

## reel-ingest.mjs
`node reel-ingest.mjs <url> --slug <kebab-name> [--root references/reels] [--lang auto] [--model path.bin] [--every 2] [--no-index]`
Downloads a reel (yt-dlp), transcribes it (whisper-cli) and cuts frames (ffmpeg) into `<root>/<slug>/`: `video.mp4`, `caption.txt`, `transcript.txt`, `frames/tNNN.NNs.jpg`, `contact-sheet.jpg`. Needs `yt-dlp`, `ffmpeg`, `ffprobe`, `whisper-cli` on PATH.
Model: `--model` (default `~/.cache/whisper/ggml-large-v3-turbo-q5_0.bin`), falling back to `~/.cache/whisper-cpp/ggml-small.bin`, else the transcript is skipped with a WARN. Tracking query params are stripped from every URL written.
Unless `--no-index`, appends a stub under `## Pending critique` in `INDEX.md` (created at the end if absent; skipped if the slug exists). Hidden testing flag `--index <path>` edits that INDEX.md instead of `<root>/INDEX.md`.
Raw material is gitignored (third-party): never `git add -f` it. Critique with the reference-critic workflow before adding rules; never take reels as truth.

## svg-audit.mjs
`node svg-audit.mjs <in.svg> [--json]`
Example: `node svg-audit.mjs logo.svg` (exit 1 if any FAIL; WARNs do not fail)
Container files (filename contains `-avatar`, `-icon` or `-app-icon`, or the first painted element is a full-bleed circle/rect >= 95% of the viewBox) print `container: yes`; margin and white-knockout checks are skipped and one group transform is allowed. `detectContainer()` is exported from `lib/audit.mjs`.

## test-sheet.mjs
`node test-sheet.mjs <in.svg> [--out sheet.png] [--brand #hex] [--dark #111]`
Example: `node test-sheet.mjs logo.svg --brand '#d6336c'` -> `_render/logo.sheet.png` + `.sheet.svg` (needs a viewBox)
Row (f) avatar: mark (white mono, 58% of the diameter, nudged 3% left) in a `--brand` circle and a `--dark` circle at 96/40/24 px. Wide marks (viewBox aspect > 1.6) switch to wordmark mode: rows sized by height (12, 16, 24, 32, 48, 64 px), no avatar row.

## palette.mjs
`node palette.mjs --base #hex [--mode golden|analogous|complementary|split|triad|tetrad|mono] [--out dir] [--name brand] [--scheme brand-led|ink-accent] [--roles "60=surface,30=dark,10=primary"] [--ink #hex] [--no-dark]`
Also generates a dark scheme (`dark-canvas`, `-surface`, `-surface-raised`, `-ink`, `-body`, `-muted`, `-hairline`, `-primary` + `-on-primary`, `-primary-text`, `-primary-soft`, `-positive`, `-attention`): own palette in OKLCH tinted toward the base hue, floors enforced (on-primary >= 4.5, primary-text aims >= 7 on canvas, positive/attention >= 4.5 on surface; light fills like yellow get near-black on-primary), ratios in the `dark` key of the json and in tokens.css comments. `--no-dark` skips it.
Example: `node palette.mjs --base '#2f6fed' --mode triad --name acme --out brand` -> `acme.palette.json`, `.tokens.css`, `.swatches.svg/.png`
`--scheme ink-accent` = 60 surface / 30 dark / 10 primary (ink + one signal color); default `brand-led` = 60 surface / 30 primary / 10 accent. `--roles` overrides the allocation (shares sum to 100; roles: surface, primary, accent, light, dark, neutral). `--ink` sets the dark role. `--mode mono` accent is the same hue at OKLCH L +-0.25 (side with better contrast on surface). Roles under 3:1 on surface get a `WARN never use ... as text on light` line (also `warnings` in the JSON).

## page-shot.mjs
`node page-shot.mjs <url|file.html> [--out dir] [--name base] [--mobile] [--slice 2200] [--scale 0.5] [--browser chrome|chromium] [--lighthouse] [--lh-only] [--lh-min n]`
Full-page screenshots (desktop 1440, mobile 390) sliced into readable parts. Uses installed Google Chrome by default (no browser download).
`--lighthouse` also runs Lighthouse (`npx --yes lighthouse@12.8.2`: the pinned package is fetched once into the npx cache; mobile + `--preset=desktop`, http/https only; local files get a WARN and are skipped) and prints a compact summary per form factor: category scores, FCP/LCP/TBT/CLS/Speed Index, LCP element selector and phases, up to 6 failing audits. Raw JSON: `<name>-lh-mobile.json` / `<name>-lh-desktop.json`. `--lh-only` skips screenshots and exits 1 if no run succeeds. `--lh-min n` implies `--lighthouse` and exits 1 if the mobile performance score is below n or could not be measured (without a gate: report only, exit 0).
Example: `node page-shot.mjs http://localhost:4320/ --lh-only --lh-min 80 --out _lh`

## text-outline.mjs
`node text-outline.mjs --font <file.ttf|otf|woff> --text "yoko" [--size 200] [--tracking 0] [--out out.svg]`
Example: `node text-outline.mjs --font brand/fonts/inter-700-normal.ttf --text atelie --tracking 20 --out wordmark.svg`
(No GSUB shaping/ligatures; kerning applied when the font exposes it. woff2 unsupported.)

## page-record.mjs
`node page-record.mjs <url> [--script steps.json] [--out dir] [--name base] [--size 1470x956] [--dpr 2] [--fps 60] [--crf 20] [--cursor|--no-cursor] [--keep-frames]`
Records a page interaction to mp4: installed Google Chrome via Playwright, CDP screencast frames, ffmpeg (libx264) encode. Needs ffmpeg on PATH. Default size/dpr come from the main macOS display (`system_profiler`, Retina -> dpr 2), fallback 1440x900 @1. A visible cursor is injected by default.
Steps JSON (array): `{"wait":ms}`, `{"move":"sel"|[x,y]}`, `{"hover":"sel"}`, `{"click":"sel"}`, `{"scroll":px}` (wheel, so smooth-scroll libs react), `{"scrollTo":"sel","offset":90}`, `{"drag":"input[type=range]","to":0.6}`, `{"type":"sel","text":"..."}`, `{"goto":"url"}`. Without `--script`: wait 3 s, scroll to bottom, wait, scroll back to top.
Example: `node page-record.mjs http://localhost:3000/ --script fixtures/record-steps.example.json --out _rec --name tour` (the example script expects a `.btn`, a `#pricing` section and a `#seats` range input; adapt the selectors to your page). Every step is validated before Chrome starts; frames are deleted on success and on failure unless `--keep-frames`.

## font-fetch.mjs
`node font-fetch.mjs <family> [--weight 400] [--style normal] [--out dir]`
Example: `node font-fetch.mjs "Space Grotesk" --weight 700` -> `brand/fonts/space-grotesk-700-normal.ttf` (prints license)

## motion-diag.mjs
`node motion-diag.mjs <url|file.html> [--sel "h1,h2,.reveal"] [--size 1440x900] [--step 80] [--gap 50] [--json] [--mobile]`
Catches scroll reveals whose hidden state is applied too late ("text is visible, then animates in") and blink/pop reveals. Loads the page (2500 ms), skips elements already in the first viewport, then scrolls with real mouse wheel events (`--step` px every `--gap` ms, so Lenis/ScrollTrigger react) and samples each matched element's effective opacity (ancestor product, split-text line children included) and position from viewport entry for ~3 s. FAIL `visible-then-animate` (entry opacity >= 0.6 then drops < 0.5 or moves > 8 px; pinned/sticky elements ignored), FAIL `never-visible` (< 0.5 opacity 3 s after entry), WARN `pop` (entry < 0.2 and full in < 250 ms). A second pass with `prefers-reduced-motion: reduce` FAILs any matched element still < 0.99 opacity ("hidden under reduced motion"). `--mobile` also runs 390x844. Uses installed Google Chrome (`channel: 'chrome'`), never downloads a browser. Exit 0 ok / 1 FAIL or usage / 2 crash.
Example: `node motion-diag.mjs fixtures/motion-bad.html` (FAIL) vs `fixtures/motion-good.html` (PASS).

## kit-export.mjs
`node kit-export.mjs <logo.svg> [--out brand/kit] [--name brand]`
Example: `node kit-export.mjs logo.svg --name acme` -> min/mono SVGs, `png/` (512, 1024), `favicon-acme/` (ico, apple-touch, icon-192/512 only; intermediates removed, so several `--name` runs share one `--out`). Container files (see svg-audit) skip the mono-black/white variants.

## css-collide.mjs
`node css-collide.mjs <file.css...> [--max-len 3] [--allow a,b] [--json]`
Finds class names styled at top level (no ancestor or compound context) in several distant rules of one stylesheet, where later rules silently override earlier ones (e.g. `.tl` for a camera corner and later for a success list). Hand-written tokenizer: strips comments/strings, descends `@media`/`@supports`/`@layer`, skips `@keyframes`/`@font-face`. FAIL = same class (+ pseudo, + @media) top-level in 2+ non-adjacent rules more than 40 lines apart with the same property set to different values. WARN = short (<= `--max-len`) or generic name (in, on, tl, who, wa, ok, new, item, card, box, title, text, wrap) top-level in 2+ separate sections. Compound-only uses (`.pill.open`) and descendant uses (`.hero .who`) count as context, so they are fine. Output is grouped by class with lines, contexts, conflicting props and a one-line prefix suggestion. Exit 1 if any FAIL.
Example: `node css-collide.mjs fixtures/css-collide-bad.css` -> FAIL `.tl` (L3 vs L44: position, top, left, width); `fixtures/css-collide-good.css` -> OK.

## hooks/svg-postwrite.mjs
PostToolUse hook (stdin = hook JSON). Audits + renders (512, 32) any written `.svg` into `_render/` and returns `additionalContext` (container files get a note instead of margin WARNs). Never fails the tool.
Example: `echo '{"tool_input":{"file_path":"/abs/logo.svg"}}' | node hooks/svg-postwrite.mjs`

## fixtures/
`symbol-clean.svg` (gradient, clean), `wordmark-text.svg` (live text + raster + external href: FAIL), `icon-stroke.svg` (strokes, transform, precision), `avatar-circle.svg` (full-bleed disc + symbol group with transform: container), `wordmark-wide.svg` (400x80 outlined paths: wordmark mode).
Shared code: `lib/cli.mjs`, `lib/svg.mjs` (mono, id prefixing, bbox, resvg), `lib/audit.mjs`.

## svg-bool.mjs
`node svg-bool.mjs <unite|subtract|intersect|cut> a.svg [b.svg] [--gap N --at Y --axis h|v --shift X] [--tight] --out out.svg`
Boolean ops with paper.js. Font outlines are loaded with the nonzero rule (overlapping contours), symbols keep their `fill-rule`. Example — split-flap cut through a wordmark:
`node svg-bool.mjs cut word.svg --gap 12 --at -70 --axis h --shift 3 --out word-cut.svg`

## lockup.mjs
`node lockup.mjs --symbol s.svg --word w.svg --mode side|stacked --out lockup.svg [--ratio 1.25] [--gap 0.38] [--align center|baseline|line:<ySym>:<yWord>]`
`node lockup.mjs --symbol s.svg --mode inline --rest rest.svg --lsb 14 --rsb 10 --cap 140 --ratio 1.3 --out logo.svg`
Layered output (symbol `evenodd` + word `nonzero`), no booleans. `inline` = the symbol replaces the first letter (`rest.svg` = the word without that letter from `text-outline.mjs`; lsb/rsb/cap from the letter's outline). Reproduces the Bate Nota logo.

## present.mjs
`node present.mjs config.json --out choose.html`
Comparison page for the user to choose by number. Config: `{title, lead, ask, brandColor, ink, canvas, options:[{id,name,desc,symbol,lockup,recommended}], contexts:["big","whatsapp","sizes","header","dark","brand"]}`. Open it with `open choose.html`.

`node present.mjs --stacks shots/ [config.json] [--comps comps/] [--screens list,edit] [--width 360] --out stacks.html`
Cross-stack grid from real screenshots `shots/<stack>/<screen>-<variant>.png` (swiftui, uikit, compose, flutter, expo, rn). Rows = screen-variant, columns = stack; `android-*` files become a separate "<Stack> · Android" column; absent cells render an explicit "missing" placeholder (QA signal). `--comps` adds a first column of approved comps (PNG/JPG/WebP; an HTML-only dir is skipped with a warning). Optional config gives `lang` (en/pt), title, lead, ask, colors, fontFaces. Images are downscaled with ImageMagick when present (360 px wide; ~1.7 MB for 6 columns x 11 rows), else embedded full size.

## Note: text-outline.mjs
Lays out glyphs itself (charToGlyph + kerning + tracking): opentype.js 2.0.1 crashes on some GSUB tables, so ligatures/contextual alternates are not applied. Fine for logos.
