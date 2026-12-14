# Web / landing rules (from curated reels)

Apply on top of `impeccable` and `apple-design`. Tokens come from DESIGN.md.

## Micro-interactions (10)
1. Confirm with a pulse on the button, not only a text swap to "saved".
2. Card expands in place (shared element) instead of cutting to a new screen.
3. Icon swap with a quick blur/scale crossfade (no hard cut = no "bug" feel).
4. Overscroll is elastic (rubber band), never a dead stop.
5. Images reveal with a mask/clip-path wipe, not only fade.
6. Modal dims the background; one focus at a time.
7. Frequently used actions open instantly, no animation. The more used, the less it moves.
8. Fitts: primary button big and near the user's current focus.
9. Hick: fewer options; cut the menu.
10. Response under 400 ms (Doherty threshold); show feedback immediately.

## Flow
- Peak-end: finish the core task on a "what you achieved" screen before returning home; goal completion gets its own screen; ask for rating/payment after the peak, never instead of it.
- Contact: one question per step (what do you need → goal → phone) → WhatsApp. No 8-field form.
- Ship checklist: custom domain, favicon set, no builder watermark, privacy policy + terms.

## Effects catalog (use one signature effect, not ten)
Liquid cursor reveal (two images, cursor = liquid mask) · 3D page flythrough on scroll · object click momentum (physics) · particle disintegration (3D points) · genie scroll (cards squeeze like macOS minimize, restore on stop) · 3D product flip with label change per half turn · hyperspace tunnel · clip-path reveal of the home · cylinder carousel · agentic build (cursors assemble the page). References: lando.com/Lando Norris, Shopify Editions, lusion.co, igloo.inc, jhey.dev, joshpuckett.me, joelcalifa.com, metalab, outpacestudios.com.

## Materials
- Apple Liquid Glass in Expo: ask for `expo-glass-effect` by name; only on floating chrome.

## Copy
- Specific > generic. Say what the product does for whom, with a number if true.
- No em dashes, no emoji bullets, no "Transforme / Revolucione / Potencialize" (Transform / Revolutionize / Supercharge) style verbs.

## Hierarchy squint test (reel hierarquia-1-2-resto, critiqued)
Reel: "1 protagonist, 2 supporting, the rest quiet, changing only size and color strength". The level split holds; "only size and color" is too narrow (weight, position, whitespace and grouping count too; NN/g).
- Blur the screenshot by 8–10 px: exactly 1 element jumps out; at most 2 more are noticed.
- At most 3 type steps + 1 caption, ratio ≥ 1.25 between steps.
- "Quiet" is never illegible: text ≥ 4.5:1 contrast and ≥ 14 px on the web. Color strength = value/contrast, not just hue.
- The main CTA is among the top 2 in contrast; don't let the CTA and the headline tie.
- Applies to marketing surfaces. On dense screens (dashboard, table) hierarchy comes from grouping and pattern, not from counting.

## Depth without 3D: product in front of the giant name (reel profundidade-sem-3d, critiqued)
Occlusion is a real and cheap depth cue. But it is a 2025–26 Dribbble cliché ("text behind image") and depends on a good photo.
- Use only with a real hero object and a clean cut-out (no halo; with contact shadow). At most 1 per site. Not suitable for SaaS/services without an object.
- Cover the BOTTOM half of the letters, not the top (the top half carries more of the word's identity). "2/3 legible" is a heuristic without a study: test by reading the word at 1x and at 375 px width.
- The name is real HTML text (not baked into the image), decorative (`aria-hidden`) with a real `h1` elsewhere; visible part ≥ 3:1.
- Hero budget: AVIF/WebP ≤ ~150 KB on mobile, `width`/`height`, preload/`fetchpriority=high`; LCP < 2.5 s in a throttled run. On mobile, redo the composition (stack or shrink the name).

## Choosing references (reel 10-marcas-para-copiar, critiqued)
Reel: "motion = Apple, onboarding = Duolingo, UI = Linear, type = Pentagram, minimalism = Muji, search = Airbnb, art direction = Aesop, dashboard = Notion, landing = Stripe, micro-interaction = Framer". A concrete reference > "make it modern", but copying the same list everyone saved breeds the sameness you want to avoid (the "Linear look" is already read as generic).
- At most 1 main reference + 2 supporting per project, chosen from BRAND.md (audience, archetype), not by popularity. Note them in BRAND.md.
- For each one, write the PRINCIPLE extracted ("Aesop: warm photo, long text, restrained palette"), not the surface. Pentagram is a studio, not a style: cite the piece.
- Don't mix conflicting aesthetics (minimal Muji + Stripe gradient).
- Test: the result must not be recognizable as the reference at first glance.
- Don't use the list of 10 brands as a default.

## Implementation lessons (Bate Nota landing, 2026-12)
- Scroll reveal: the hidden state is applied BEFORE the element enters the screen (`gsap.set` in the split), otherwise the user sees the text and then it "flickers" while animating. A headline already visible on load does not animate. Never re-animate on resize.
- Scroll-entry durations ≥ 1 s with a soft ease-out; 0.5–0.7 s reads as "flickering". Lenis (lerp ~0.085) tied to the GSAP ticker keeps scenes jerk-free.
- Global CSS of a single page: prefix classes per component (`zp-`, `zs-`, `ok-`); collisions of short names (`.tl`, `.in`, `.who`) broke things 4 times.
- Mouse interactions (magnetic, 3D tilt) only under `(hover:hover) and (pointer:fine)` and only after the CSS entry finishes (`transform` conflict).
- Without JS and under `prefers-reduced-motion`: all content visible and final values.
