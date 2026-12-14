---
name: web-landing
description: Build a landing page or marketing site from an approved brand, in the order that worked on the Bate Nota landing: 3 first-fold directions as HTML comps, one-file prototype, port to the framework, then one feature per round with visual approval. Use when the user asks for a landing page, site, sales page ("página de vendas"), hero, section, first fold, marketing site, or to port/animate an approved page. Requires BRAND.md and DESIGN.md.
---

# atelie · web-landing

You build the page; the user decides by looking. Never build the whole page before a direction is approved (BACKLOG #17: a full page built unapproved came out as a generic SaaS template: white cards, medium titles, brand vanished).

Scripts: `${CLAUDE_PLUGIN_ROOT}/scripts/` (`page-shot.mjs`, `present.mjs`; see its README). Speak the user's language; ask questions in plain words, no jargon.

## 1. Preconditions

1. `BRAND.md` and `DESIGN.md` exist (root or `docs/brand/<brand>/`). Missing BRAND.md: run `brand-strategy`. Missing DESIGN.md: run `color-type`. Do not start a page without them.
2. Read `../studio/references/anti-ai-look.md` and `../studio/references/web-anti-ai.md` (relative to this skill's base directory) before drafting anything. Use installed `impeccable` / `apple-design` for craft, with this DESIGN.md as the source of tokens.
3. Inventory existing material (old landing, drafts, copy, screenshots). It is evidence, not decision: ask what stays. Never inherit a metaphor the user did not approve (case-bate-nota: a rejected landing's metaphor cost three rounds).
4. Get real copy (headline, subhead, CTA, proof). No lorem ipsum, no "Your headline here".

## 2. Three directions, first fold only

Build 3 standalone HTML comps (`comps/dir-a.html`, `dir-b.html`, `dir-c.html`) of the first fold only, with real copy.

- Each direction differs in structure and idea, not in color swap. Each has a one-line principle (not a surface: "type as hero, one flat color").
- Replace a rejected metaphor with another strong idea, never leave a void (BACKLOG #18): giant type, full-bleed color, or the product itself (e.g. the conversation) as hero.
- Pick references per the reference-picking section of `web-anti-ai.md`: extract the principle, do not copy the look.
- Render each at desktop (1440) and mobile (390):
  `node page-shot.mjs comps/dir-a.html --out comps/_shots --name dir-a --mobile`
  If the fold has entrance animation, shoot after it settles (page-shot full-page can miss final animated state; BACKLOG #19), or screenshot only the viewport by hand.
- Show the three side by side with `present.mjs` (desktop + mobile per option) and `open` it on the user's machine. Recommend one, ask for a number.
- Run the squint test (`web-anti-ai.md` hierarchy) and the art-director agent on the PNGs before showing.

Checkpoint: user picks a number. Loop on the fold until approved.

## 3. Full-page prototype (one HTML file)

- Single file `comps/landing.html`, tokens from DESIGN.md as CSS variables, system or fetched fonts (`font-fetch.mjs`).
- Build section by section from the approved fold down. After each section: screenshot, `Read` the PNG, show/open it, get a go before the next.
- Motion in the prototype is CSS only, minimal. The full motion layer comes after the port.
- One signature effect, not ten. Hierarchy: one thing biggest, the rest clearly subordinate.

## 4. Port to the target framework

- Detect the stack (e.g. Next.js static export). Keep the approved markup and CSS; do not "improve" it during the port.
- Prefix component classes (`hero-`, `faq-`, ...). Short generic names (`.tl`, `.in`, `.who`) collided four times in one global stylesheet.
- Map DESIGN.md tokens to the project's CSS variables; do not duplicate values.
- Compare the ported page against the prototype with `page-shot` before moving on. Any visual drift is a bug.
- Do not commit unless the user asks.

## 5. One feature per round

Features after the port (scroll reveals, smooth scroll, form, WhatsApp CTA, pricing toggle, etc.): one per round.

1. State the feature in one line.
2. Implement it.
3. Show it: screenshot (desktop + mobile) and/or open the page for the user.
4. Wait for approval, then next. Commit only when the user asks.

## 6. Motion layer rules

Full rationale in the implementation-lessons section of `web-anti-ai.md`.

- Set the hidden state BEFORE the element enters the viewport (e.g. `gsap.set` at split time), otherwise the text shows and then "blinks" into animation. A title visible on load does not animate.
- Scroll-entrance durations >= 1 s, soft ease-out. 0.5 to 0.7 s reads as flicker. With Lenis (lerp ~0.085) tie it to the GSAP ticker.
- Never re-animate on resize.
- No JS and `prefers-reduced-motion: reduce`: all content visible at final values.
- Mouse-only interactions (magnetic, 3D tilt) only inside `(hover:hover) and (pointer:fine)`, and only after the CSS entrance finishes (`transform` conflict).
- Animate `transform` and `opacity` only.

## 7. QA gates (every round)

- `page-shot` desktop + mobile, then `Read` the PNGs. Look for overflow, clipped text, broken order on 390 px.
- Project checks: typecheck, build, e2e (whatever `package.json` defines). Fix before showing.
- Scripts in `../../scripts/` (relative to this skill's base directory; run with `--help` first): `motion-diag.mjs` (text visible before its reveal, reduced-motion), `css-collide.mjs` (the same class defined in unrelated blocks of a global stylesheet), `page-shot.mjs --lighthouse` (scores, LCP element; `--lh-min` as a gate), `page-record.mjs` (demo video). If a script is missing in an older install, do the check by hand; do not invent it.
- Contrast from DESIGN.md is already proven; do not introduce off-token colors.
- Nested radii: for every card/button/image pair near a corner, `r_outer − r_inner` = padding + border (±1 px). Rule and exemptions: `../color-type/SKILL.md` § Nested radii.

## 8. Delivery

- Lighthouse pass (performance, accessibility, SEO, best practices); fix what fails, report scores.
- Privacy and terms pages (`/privacy`, `/terms`), linked from the footer and any form.
- Favicon set from `kit-export.mjs` (the approved logo), plus `apple-touch-icon` and manifest icons.
- OG image 1200x630 (+ Twitter card): render from the brand, check with `page-shot`. Title, description, canonical.
- JSON-LD (`Organization`, `WebSite`, plus `Product`/`FAQPage` if the content has them). Validate it parses.
- Demo video for stakeholders: screen recording of the scroll and key interactions (`page-record.mjs`, or `remotion-best-practices` for an edited piece).
- Final summary to the user: what shipped, scores, open items. Do not push or deploy unless asked.

## Rules of thumb

- Show, don't describe: render and look before claiming a visual is good.
- Recommend one option; do not hand over a menu.
- Ask for a number or a yes/no, never "approve the direction?" in jargon.
- When the user rejects something, record why in BRAND.md decisions log.
