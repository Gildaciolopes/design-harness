---
name: image-prompts
description: Write production-grade prompts for external image models (ChatGPT/GPT Image, Ideogram, Nano Banana/Gemini, Midjourney, Recraft, FLUX) for brand work — moodboards, logo mockups with an attached logo, packaging, signage, social posts, illustrations, product shots, hero images, textures. atelie never generates raster images itself; it writes the prompt, the attachments list and the acceptance checklist. Use when the user wants mockups, moodboards, imagens, ilustrações, fotos de produto, "prompt pro ChatGPT/Midjourney", or any raster visual.
---

# atelie · image-prompts

Read `BRAND.md` and `DESIGN.md` first. Prompts are in **English** (models follow it best); explanation to the user in their own language. Save every prompt set to `brand/prompts/<topic>.md`.

## Choose the model (say why)
| Need | Best bet |
|---|---|
| Mockup applying the user's real logo (cup, sign, card, packaging) | **GPT Image (ChatGPT)** — attach the logo PNG; strong instruction following and edits |
| Exact text in the image (poster, packaging copy) | **Ideogram** or GPT Image |
| Fast multi-direction exploration / iterative edits | **Nano Banana (Gemini)** |
| Moodboard, mood, lighting, editorial photography | **Midjourney** (use `--ar`, `--style raw`, `--sref` with brand refs) |
| Native vector illustration / icon sets | **Recraft** (vector mode) |
Model names/versions change fast; if the user names a version, use their naming.

## Prompt anatomy (fill every slot, no filler words)
1. **Subject & action** — what, concretely.
2. **Context/setting** — place, surface, props tied to BRAND.md (not generic office/desk).
3. **Composition** — framing, angle, focal length (e.g. "35mm, eye level, subject left third, generous negative space right").
4. **Light** — direction, quality, time ("soft window light from left, late afternoon, gentle falloff").
5. **Material & texture** — paper stock, ceramic glaze, brushed aluminum, grain.
6. **Palette** — exact hex from DESIGN.md with roles ("background #F9FAFF, accent #F76600 only on the logo").
7. **Style reference** — photographic / editorial / risograph / gouache… (no artist names of living artists).
8. **Text** — exact strings in quotes, or "no text".
9. **Constraints** — "use the attached logo exactly as provided; do not redraw, recolor, distort or add effects"; aspect ratio; what must not appear.
10. **Negative list** — pulled from `../studio/references/anti-ai-look.md` (no glossy plastic, no purple-teal lighting, no floating devices, no extra fingers, no lens flares, no fake UI text).

## Templates
- `references/templates.md` — moodboard (3 directions), logo mockups by industry (café, fintech, app, game, apparel, signage), social post, hero image, texture/pattern, product shot, app store screenshots background.

## Deliverable format (per prompt)
```markdown
### <name> — <model>
**Attach:** brand/kit/<file>.png (transparent) [+ refs]
**Prompt:**
<prompt>
**Settings:** aspect 4:5 · quality high · (MJ: --ar 4:5 --style raw --sref …)
**Check before accepting:** logo unaltered · colors match hex · no garbled text · hands/edges clean · fits BRAND.md adjectives
```
Ask the user to drop accepted images in `brand/refs/` or `brand/mockups/`; Read them and judge against the checklist before using them in the brandbook or site.
