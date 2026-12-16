# atelie: usage, structure and evals

Details that used to live in the README. The [README](../README.md) has the install commands, the quick start and the proof.

## Usage

Raster images are left to external models (GPT Image, Ideogram, Nano Banana, Midjourney); atelie writes the prompts. Motion pieces (logo reveals) are the next phase.

Start with the `atelie:studio` skill ("I want a visual identity for X"). It reads or creates `BRAND.md` and `DESIGN.md` (at the repo root or in `docs/brand/<brand>/`) and routes to `brand-strategy`, `logo-svg`, `color-type` and `image-prompts`. Decisions are made through comparison pages opened in the browser (`scripts/present.mjs`).

For a site, `atelie:web-landing` takes an approved brand through 3 first-fold directions, an approved prototype, the port to your framework and the QA gates (`page-shot --lighthouse`, `motion-diag`, `css-collide`, `page-record` for a demo video).

For an app, `atelie:app-ui` detects the stack (SwiftUI, UIKit, Compose, React Native/Expo, Flutter), writes DESIGN.md tokens as platform theme code, gets one key screen approved out of 3 directions, then builds the flow with platform conventions and app QA gates (simulator screenshots, largest text size, dark mode, screen reader labels).

External references (Instagram reels, sites, tips) are never taken as truth: `reel-ingest` pulls the material, then `reference-critic` and `design-researcher` critique it in parallel before any rule enters the harness (`plugin/skills/studio/references/critique-references.md`).

Skill triggers also match Portuguese phrases (for example "identidade visual", "nova marca").

## Structure

- `plugin/skills/` — studio, brand-strategy, logo-svg, color-type, image-prompts, web-landing, app-ui
- `plugin/agents/` — `art-director` (adversarial critic of rendered PNGs), `reference-critic` (critique of external reels/sites/tips) and `design-researcher` (web evidence check for claims)
- `plugin/hooks/` — renders and audits every `.svg` written
- `plugin/scripts/` — see [`plugin/scripts/README.md`](../plugin/scripts/README.md)
- `references/` — index of 23 curated reels with critiques (`reels/INDEX.md`; videos, frames and transcripts stay local only, since they belong to their creators), research, installed tools
- [`PROPOSAL.md`](../PROPOSAL.md) (architecture proposal) · [`BACKLOG.md`](../BACKLOG.md) (findings from real use)

Third-party skills used alongside (installed separately): impeccable, logo-design (kaankiziltug), apple-design and animations (Emil Kowalski), motion-design (LottieFiles), remotion-best-practices. Optional: [cantos-apple](https://github.com/feBittar/cantos-apple) as a one-command audit of nested corners in an existing app (strong on SwiftUI); atelie's own rule differs in one point: it reduces padding before raising the outer radius.

## Evals

`plugin/evals/` holds regression cases for real lessons (generic SaaS landing, app screen without platform, word-as-shape logo, reel-as-truth, landing without approved direction, scroll-reveal flash, logo without brief, and the app lessons: `user-wants-orange-app` and `rejected-hue-no-ban` (the owner picks the hue, no hue is banned), `merged-tap-targets` (two targets in one accessible row, unrevealed swipe actions), `screenshot-only-interaction-qa` (screenshots do not prove swipe/undo; run UI flows)). Each case is `prompt.md` plus `graders/*.md` (LLM pass/fail criteria, regex checks, and a skill-fired indicator). They run with the official command, from the plugin directory (costs real model calls):

```bash
cd plugin
claude plugin eval . --trust-plugin                                            # whole suite, with/without-plugin arms
claude plugin eval . --trust-plugin --case word-as-shape-logo --runs 1 --ablation none   # one cheap case
```

Results land in `plugin/evals/results/<timestamp>/` (`report.html`, `aggregate-result.json`). Requires a recent Claude Code (`claude update`).

## README images

The images in `docs/readme/` are built from the Corredor test app's screenshots and comps; credits and font licenses are in [`readme/CREDITS.md`](readme/CREDITS.md).
