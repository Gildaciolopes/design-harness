# Research: existing design skills/harnesses (2026-12-12)
Stars/license verified via `gh api` on 2026-12-12.

| Repo | ★ | Lic | What it is | Verdict |
|---|---|---|---|---|
| pbakaus/impeccable | 125k | Apache-2.0 | 24 commands (shape/init/document/critique/audit/polish/animate…), PRODUCT.md + DESIGN.md, deterministic 63-rule detector (hook, `npx impeccable detect`, SARIF) | install — web/UI base |
| kaankiziltug/logo-design-skill | 9.2k | MIT | skills/logo-design: SKILL.md + references/ (12 guides: principles, brief, SVG construction, tests, critique, system) + scripts/ (SVG audit, small-size/1-color/contrast test sheets, PNG render, variant export) + brandbook templates/ + 1400 logo SVGs. Flow brief→research→8-12 concepts→3 in SVG→test→checkpoint→kit | install/study — structural model for logo |
| emilkowalski/skills (apple-design) | 65k | MIT | Apple fluid interfaces for web: springs, interruption, gestures, materials | install |
| google-labs-code/design.md | 30k | Apache-2.0 | DESIGN.md spec + `npx @google/design.md lint` (tokens, WCAG contrast) | adopt as the token contract |
| LottieFiles/motion-design-skill | 4.5k | MIT | agnostic motion principles, 8-step checklist, personality archetypes | install |
| remotion-dev/skills | 9.2k | — | remotion-best-practices (router → rules) | install for video |
| Leonxlnx/taste-skill | 129k | MIT | anti-slop, VARIANCE/MOTION/DENSITY dials | take ideas (dials, anti-pattern list) |
| VoltAgent/awesome-design-md | 139k | MIT | DESIGN.md files extracted from ~59 brands | reference library |
| nextlevelbuilder/ui-ux-pro-max-skill | 163k | MIT | searchable DB of styles, palettes, font pairs + CLI | take the DB idea |
| anthropics/skills | 207k | — | frontend-design, canvas-design (philosophy→render), brand-guidelines, webapp-testing (Playwright) | take patterns |
| neonwatty/logo-designer-skill | 230 | MIT | interview → explore → refine → PNG | take the interview |
| Tejashmakwana/motionmaxxing | 2.2k | Apache-2.0 | captures a site's brand → motion film, scripted quality gates | take the gates |
| NiazMorshed2007/reanimate | 3.8k | MIT | animation reverse engineering + frame diff | take frame-diff verification |
Also (not checked in depth): charlie947/motion-graphics-skills (probably "mg-styles-15"), alchaincyf/huashu-design, Owl-Listener/designpowers, adityaraj0421/naksha-studio (multi-role studio), vercel-labs/agent-skills (web-design-guidelines — already installed).

## Patterns of the best ones
1. Thin SKILL.md = router; `references/` on demand.
2. Persistent project context files (PRODUCT.md/DESIGN.md) read first.
3. Anti-patterns as deterministic scripts, not just prose.
4. Staged flow with a human checkpoint (diverge 8-12 → build 3 → test → recommend).
5. Measurable gates (small size, 1 color, contrast, WCAG lint, frame-diff).
6. Render → look → critique → fix loop.
7. Dials/archetypes to steer without rewriting the prompt.
8. Philosophy before artifact.
9. Roles as separate agents (strategist, art director, designer, reviewer).
