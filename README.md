# design-harness · plugin `atelie`

A Claude Code plugin that takes a design job from brief to shipped screens, and checks every step by rendering the result and looking at it.

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero-dark.svg">
  <img src="docs/readme/hero-light.svg" width="560" alt="Pipeline, top to bottom: brief, logo, color and type, screens, then four app stacks, with a QA box: rendered and looked at at every step, contrast and 16 px checked, Maestro flows on every stack.">
</picture>
</p>

## See it work: one spec, four stacks

To test the harness end to end, atelie designed and built Corredor, a shopping-list app for Brazilian supermarkets (its UI is in Portuguese). The same approved screen ships on SwiftUI, Jetpack Compose, Flutter and React Native/Expo.

<p align="center">
  <img src="docs/readme/proof-four-stacks.png" width="640" alt="The Corredor shopping list on four stacks, in a two by two grid: SwiftUI on iOS, Jetpack Compose on Android, Flutter on iOS and Expo on iOS. Same layout, icons, blue and labels; the system chrome differs by design.">
</p>

The category icons are one library (Lucide) on every stack, checked side by side:

<p align="center">
  <img src="docs/readme/icon-parity.png" width="560" alt="A grid of the eleven category icons: one row per category (Hortifruti, Padaria, Laticínios, Açougue, Mercearia, Bebidas, Congelados, Limpeza, Higiene, Pet, Outros), one column per stack (SwiftUI iOS, Compose Android, Flutter iOS, Expo iOS). Each row shows the same drawing four times; the Laticínios row is on blue tiles because it is the selected aisle in each capture.">
</p>

<p align="center">
  <img src="docs/readme/maestro-flow.gif" width="300" alt="Looping recording of five frames from four Maestro flows on the SwiftUI app, each captioned with its flow: add an item, edit it, swipe to delete, undo, finish the trip.">
</p>

Frames come from four Maestro flows (1, 3, 4 and 5), each started from the same seeded list. The third and fourth frames are one flow (flow 4): delete, then undo.

**Screenshots do not prove interaction.** Swipe, undo and multi-step flows are driven by [Maestro](https://maestro.mobile.dev) flows on every stack, from one shared set of accessibility labels.

6 flows on 6 stack and platform targets (SwiftUI on iOS, Compose on Android, Flutter and Expo on both): **36/36 pass**. Before passing, the flows caught 10 bugs the screenshots had missed: merged tap targets, a hidden swipe action that was still tappable, a dialog crash on Android, labels that differed per stack.

Flow templates: [`plugin/skills/app-ui/templates/maestro`](plugin/skills/app-ui/templates/maestro).

## Before and after

The first Corredor comps were rejected: hard to read, and the aisle-sign metaphor ran the layout. The second round started from the platform's own list pattern. The harness now writes that into its rules. The owner picks the hue; no hue is banned.

<p align="center">
  <img src="docs/readme/before-after.png" width="640" alt="Two phone screens of the same shopping list, from different sample lists. Left, the rejected v1 comp: ALL-CAPS aisle plates as section headers (marked A) and small light-gray quantities (marked B), with red annotations. Right, the approved v2 as built in the SwiftUI app: add field on top (1), icon chips with sentence-case titles (2), one main action in blue (3), with green annotations. Below, what the harness enforces: a readability floor, native patterns first, and the owner picks the hue.">
</p>

## What it learned

Six lessons from building with atelie, each now a rule or a check in the harness.

<p align="center">
  <img src="docs/readme/learned-1-nested-corners.png" width="600" alt="The real add field from the Corredor screen, then a to-scale diagram: outer radius 12, the 36 pt button inset 6 pt from the top and bottom of the 48 pt field (10 pt on the right), so the inner radius is 12 minus 6 equals 6. Below, two rounded rectangles: inner 12 inside outer 12 looks pinched, inner 6 inside outer 12 looks right.">
</p>

Rule: [`color-type` skill, Nested radii](plugin/skills/color-type/SKILL.md); per-platform how-to: [`nested-radii.md`](plugin/skills/color-type/references/nested-radii.md)

<p align="center">
  <img src="docs/readme/learned-2-targets-and-type.png" width="600" alt="Hand-annotated list rows. A blue box marks a 44 pt tap target around a small check circle, 48 dp on Android. Notes circle body text at 17 pt or more in sentence case and secondary text at 15 pt or more with contrast of at least 4.5 to 1. A line gives the floor per platform and says it must survive the largest text size.">
</p>

Rule: [`app-ui` skill](plugin/skills/app-ui/SKILL.md), touch targets and readability floor

<p align="center">
  <img src="docs/readme/learned-3-label-contract.png" width="600" alt="A list row with two boxes, blue and green: target 1, the check circle, labelled Pôr Alface no carrinho; target 2, the name and quantity, labelled Alface, 1 un. Below, SwiftUI, Compose, Flutter and Expo each ticked: the same two labels on every stack.">
</p>

Rule: [`a11y-contract.md`](plugin/skills/app-ui/references/a11y-contract.md) (the table format, with English example labels; Corredor uses its own Portuguese labels)

<p align="center">
  <img src="docs/readme/learned-4-logo-tests.png" width="600" alt="Four tiles with the Corredor mark, a hanging aisle sign with a C: at 16 pixels, actual size and 8 times zoomed; in one color; reversed on dark; and in a rounded-square app icon with the optical center marked.">
</p>

Rule: [`construction.md`](plugin/skills/logo-svg/references/construction.md)

<p align="center">
  <img src="docs/readme/learned-5-landing-order.png" width="600" alt="Generic sketch of the landing page order: three first-fold wireframes A, B and C, the user picks B, then approved first fold, one-file prototype, port to framework, one feature per round. A checklist strikes out purple gradient, three identical cards and a generic headline.">
</p>

Rule: [`web-landing` skill](plugin/skills/web-landing/SKILL.md) and [`anti-ai-look.md`](plugin/skills/studio/references/anti-ai-look.md)

<p align="center">
  <img src="docs/readme/learned-6-critique-references.png" width="600" alt="Flow diagram: a reel, site or tip goes in parallel to reference-critic (what do I actually see, is it already covered) and design-researcher (is it true, with sources). Both feed one decide step: research wins on facts, the critic on visual quality. The outcome is either a testable rule tagged critiqued, or do not add, with the reason written down.">
</p>

Rule: [`critique-references.md`](plugin/skills/studio/references/critique-references.md)

## Install / update

```bash
claude plugin marketplace add Gildaciolopes/design-harness   # first time (or a local clone path)
claude plugin install atelie@atelie-local                     # first time
claude plugin update atelie@atelie-local                      # after pulling / editing
cd plugin/scripts && npm install                              # script dependencies (clone needed for scripts)
```

**Restart Claude Code** after installing or updating: skills and hooks only load in a new session.

System tools: `brew install resvg potrace imagemagick librsvg ffmpeg` · `npm i -g svgo` · Playwright uses your installed Google Chrome. For `reel-ingest`: `brew install yt-dlp whisper-cpp` plus a whisper ggml model.

## Quick start

```text
Use atelie:studio: I want a visual identity for <project>.
Use atelie:app-ui: design the main screen of my app, then build it on my stack.
Use atelie:web-landing: build a landing page from the approved brand.
```

Skill triggers also match Portuguese phrases (for example "identidade visual", "nova marca").

## Skills and agents

| Skill | What it does |
|---|---|
| `studio` | Entry point. Reads or creates `BRAND.md` and `DESIGN.md`, routes to the others |
| `brand-strategy` | Interview, positioning, semiotic table, voice; writes `BRAND.md` |
| `logo-svg` | Logos as hand-written SVG, with a render-look-critique loop and a kit export |
| `color-type` | Palette with proven contrast, type scale, radius and spacing tokens; writes `DESIGN.md` |
| `image-prompts` | Prompts for external image models (GPT Image, Ideogram, Nano Banana, Midjourney); atelie does not generate raster images |
| `web-landing` | 3 first-fold directions, one-file prototype, port, QA gates |
| `app-ui` | Native screens for SwiftUI, UIKit, Compose, Flutter, React Native/Expo, with app QA gates |

| Agent | What it does |
|---|---|
| `art-director` | Adversarial critic of rendered PNGs, scored against the brief |
| `reference-critic` | Judges external reels, sites and tips, proposes one testable rule or "don't add" |
| `design-researcher` | Checks design claims against sources |

A hook renders and audits every `.svg` written, and the Node scripts in `plugin/scripts/` do the QA (screenshots, Lighthouse, motion and CSS checks, demo videos).

More in [docs/usage.md](docs/usage.md): usage details, repository structure, evals and third-party skills. Also [PROPOSAL.md](PROPOSAL.md) and [BACKLOG.md](BACKLOG.md).

## License

MIT, see [LICENSE](LICENSE). The third-party skills mentioned in [docs/usage.md](docs/usage.md) have their own licenses. Asset and font credits for the images above: [docs/readme/CREDITS.md](docs/readme/CREDITS.md).
