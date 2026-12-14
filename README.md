# design-harness · plugin `atelie`

A design harness for Claude Code: brand strategy, SVG logos, color and type systems, prompts for image-generation models, and (upcoming phases) landing pages and motion.

atelie is a Claude Code plugin made of skills, an adversarial art-director agent, a hook that renders and audits every SVG you write, and a set of Node scripts. Raster images are left to external models (GPT Image, Ideogram, Nano Banana, Midjourney); atelie writes the prompts.

## Install / update

```bash
claude plugin marketplace add Gildaciolopes/design-harness   # first time (or a local clone path)
claude plugin install atelie@atelie-local                     # first time
claude plugin update atelie@atelie-local                      # after pulling / editing
cd plugin/scripts && npm install                              # script dependencies (clone needed for scripts)
```

**Restart Claude Code** after installing or updating: skills and hooks only load in a new session.

System tools: `brew install resvg potrace imagemagick librsvg` · `npm i -g svgo` · Playwright via `npx`.

## Usage

Start with the `atelie:studio` skill ("I want a visual identity for X"). It reads or creates `BRAND.md` and `DESIGN.md` (at the repo root or in `docs/brand/<brand>/`) and routes to `brand-strategy`, `logo-svg`, `color-type` and `image-prompts`. Decisions are made through comparison pages opened in the browser (`scripts/present.mjs`).

Skill triggers also match Portuguese phrases (for example "identidade visual", "nova marca").

## Structure

- `plugin/skills/` — studio, brand-strategy, logo-svg, color-type, image-prompts, web-landing
- `plugin/agents/` — `art-director` (adversarial critic of rendered PNGs), `reference-critic` (critique of external reels/sites/tips) and `design-researcher` (web evidence check for claims)
- `plugin/hooks/` — renders and audits every `.svg` written
- `plugin/scripts/` — see `plugin/scripts/README.md`
- `references/` — index of 22 curated reels with critiques (`reels/INDEX.md`; videos, frames and transcripts stay local only, since they belong to their creators), research, installed tools
- `PROPOSTA.md` (architecture proposal) · `BACKLOG.md` (findings from real use)

Third-party skills used alongside (installed separately): impeccable, logo-design (kaankiziltug), apple-design and animations (Emil Kowalski), motion-design (LottieFiles), remotion-best-practices.

## Evals

`plugin/evals/` holds regression cases for real lessons (generic SaaS landing, word-as-shape logo, reel-as-truth, landing without approved direction, scroll-reveal flash, logo without brief). Each case is `prompt.md` plus `graders/*.md` (LLM pass/fail criteria, regex checks, and a skill-fired indicator). They run with the official command, from the plugin directory (costs real model calls):

```bash
cd plugin
claude plugin eval . --trust-plugin                                            # whole suite, with/without-plugin arms
claude plugin eval . --trust-plugin --case word-as-shape-logo --runs 1 --ablation none   # one cheap case
```

Results land in `plugin/evals/results/<timestamp>/` (`report.html`, `aggregate-result.json`). Requires a recent Claude Code (`claude update`).

## License

MIT, see [LICENSE](LICENSE). The third-party skills mentioned above have their own licenses.
