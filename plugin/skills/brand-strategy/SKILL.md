---
name: brand-strategy
description: Brand strategy and brief for a new or existing project — interview, positioning, audience, adjectives, archetype, category clichés, semiotic table (icon/index/symbol), sign type choice (logotipo/isotipo/imagotipo/isologo), voice, and moodboard prompts. Produces BRAND.md. Use before any logo, palette or brand visual work, when the user says "nova marca", "identidade visual", "rebrand", "branding", "quem é minha marca", or when BRAND.md is missing.
---

# atelie · brand-strategy

Goal: a short, sharp `BRAND.md` that makes every later visual decision arguable. No visuals in this skill except moodboard prompts.

## 1. Interview (one message, max 7 questions, skip what the repo already answers)

Read the project first (README, package.json, landing copy, existing assets). Then ask only what's missing (in the user's language):

1. Exact name (spelling, pronunciation) and why that name.
2. What it does, for whom, in one sentence. Main competitor/alternative.
3. 3–5 adjectives the brand **is** and 2 it can **never** be.
4. Where the brand will live first (app icon, site, storefront, packaging, social media, game).
5. Constraints: mandatory colors/elements, old brand to preserve, deadline.
6. References you love or hate (links/images) — any field, not just logos.
7. Ambition: does the brand need to grow into other products? (Wollner: a sign tied to the product ages.)

Fast track: if the user wants speed, state assumptions explicitly and continue.

## 1b. Inventory of what already exists (before any pillar)

List existing brand material (old/new landings, panel UI, logos, metaphors, colors, fonts) in a short table: item · where · what it says. Then ask in plain words which of them **stay** ("the airport-board idea from the yellow landing: does it stay or go?"). Anything the user hasn't approved is evidence, never a pillar. If the user said they dislike a piece, its metaphors are out unless they bring them back.

## 2. Strategy (write it, don't show the work)

- **Positioning**: for [audience], [brand] is the [frame] that [benefit] because [reason to believe].
- **Archetype** (pick 1 primary + 1 secondary, see `references/archetypes.md`): it steers voice, color temperature, shape language.
- **Category clichés**: list the 5–8 visual clichés of the category (fintech: blue, shields, arrows up, globes; café: bean, cup, steam; dev tools: brackets, terminal, nodes). They are off-limits unless reinvented.
- **Word map**: name / offering / adjectives / promise → nouns, metaphors, opposites, cultural references (language of origin, place, founder story). Circle intersections.
- **Semiotic table** (Peirce, via Kimura): for the 2–3 strongest ideas fill

  | Icon (looks like) | Index (trace, cause, physical link) | Symbol (convention, culture) |
  |---|---|---|

  Prefer index and symbol routes; icon only with a twist. Example: "Novo Equilíbrio" (running) → sneaker / speed trail / scale → New Balance uses index + letters (symbol).
- **Sign type** (Portuguese/Spanish vocabulary): logotipo (type only) · isotipo (symbol only) · imagotipo (symbol + type, separable) · isologo (inseparable). Recommend one with a reason tied to where the brand lives (app icon needs a standalone symbol → imagotipo/isotipo; long name with character → logotipo).
- **Story seed**: one human, specific origin hook (Yoko Coffee: a spilled coffee ring + 豆 "mame" that looks like a little cup). If none exists, propose 2 candidates from the word map.
- **Voice**: 3 do / 3 don't, plus one sample sentence.

## 3. Moodboard prompts (optional, raster via external AI)

Write 3 prompts with the `image-prompts` skill, one per direction (e.g. material/texture, typography/lettering, environment/application). Save in `brand/prompts/moodboard.md`. Ask the user to drop the results they like in `brand/refs/`; Read them before the logo stage.

## 4. Output

Write `BRAND.md` from `../../templates/BRAND.template.md` (relative to this skill's base dir). Keep it under ~150 lines. End your message with: the recommended direction in one sentence, the chosen sign type, and the next step (`logo` concepts). Stop and wait.

## References
- `references/archetypes.md` — 12 archetypes with shape/color/type/voice cues.
- `../studio/references/anti-ai-look.md` — what not to do.
