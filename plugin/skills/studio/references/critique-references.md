# Critique external references (reels, sites, shots, "pro tips")

Principle: **reels are never absolute truth; the reel's own "pro" example must pass our tests.** A reference is evidence of a claim, not a rule. Authors sell kits, courses and followers; examples are cherry-picked. Nothing enters the harness until it is criticized and turned into a testable rule (or discarded).

## Workflow

1. **Ingest.** Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/reel-ingest.mjs <url> --slug <slug>` (it also appends a stub under `## Pending critique` in INDEX.md). Without its tools, by hand: `yt-dlp` (video + caption), `whisper` (transcript), `ffmpeg` (frames and a contact sheet). For a site or shot: `scripts/page-shot.mjs` or the user's screenshots. Output folder: `references/reels/<slug>/` (`frames/`, `transcript.txt`, `caption.txt`, `contact-sheet.jpg`).
2. **Critique in parallel.** In ONE message launch both agents with the same material:
   - `reference-critic`: paths to contact sheet, frames, transcript, caption (or screenshots) + harness root. It reads the harness files first, judges what it sees, returns per reference: claim, what's right, what's wrong, already covered, one testable rule + target file or "don't add".
   - `design-researcher`: the numbered list of the claims extracted from the material. It returns verdict (holds / partly / doesn't), sources with type, caveats, or "no source found".
3. **Synthesize (lead).** Per reference, compare both outputs:
   - Agree: write the rule.
   - Disagree (critic says fine, research says doesn't, or the reverse): research wins on facts, critic wins on visual quality; if still unclear, drop the rule or mark it as a heuristic.
   - Merge duplicates with existing rules instead of adding near-copies.
   - Keep only rules a person can test in under a minute.
4. **Write rules** into the right file, each tagged `(critiqued)` and phrased as a test:
   - web/landing/motion → `references/web-anti-ai.md`
   - visual anti-patterns, any medium → `references/anti-ai-look.md`
   - logo/brand craft → `plugin/skills/logo-svg/references/lessons-from-reels.md`
5. **INDEX entry** in `references/reels/INDEX.md`: move the `## Pending critique` stub (if any) under a dated batch heading ("Batch YYYY-MM-DD"), per reference: `### slug — author (url)`, then `- Claim:` (one line) and `- Critique:` (what the critique found + the rule it became, or why nothing was added). Mention the sources that decided the verdict.
6. **Raw material stays local.** Videos, frames, transcripts, captions and contact sheets are the creators' property and are gitignored; only the analysis is committed. Check `git status` shows none of them.

## Bias checklist (both agents and lead)

- Sales funnel: is the reel selling a kit, course or tool?
- Does the author's own "pro" example pass 16 px, no-caption, mono, contrast ≥ 4.5:1, and reduced-motion?
- Performance and a11y cost of the effect.
- Sameness: if everyone copies it, it is a template look now.
- One striking example is not evidence; look for the principle underneath.

Gold standard of the output: the "Batch 2026-12-14" section of `references/reels/INDEX.md`.
