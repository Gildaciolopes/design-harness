#!/usr/bin/env node
// Claude Code PostToolUse hook: audit + render any .svg just written. Never fails the tool.
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, extname, join, sep } from 'node:path';
import { auditSvg } from '../lib/audit.mjs';
import { renderPng } from '../lib/svg.mjs';

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const file = input?.tool_input?.file_path;
  if (typeof file === 'string' && /\.svg$/i.test(file) && existsSync(file)) {
    const parts = file.split(sep);
    if (!parts.includes('_render') && !parts.includes('node_modules')) {
      const text = readFileSync(file, 'utf8');
      const a = auditSvg(text, basename(file));
      const dir = join(dirname(file), '_render');
      mkdirSync(dir, { recursive: true });
      const base = basename(file, extname(file));
      const pngs = [];
      let renderNote = '';
      for (const n of [512, 32]) {
        try { const p = join(dir, `${base}@${n}.png`); renderPng(file, p, n, 'transparent', 2000); pngs.push(p); }
        catch (e) { renderNote = ` (render failed: ${String(e.message).slice(0, 120)})`; break; }
      }
      const findings = a.checks.filter((c) => c.level !== 'PASS').map((c) => `${c.level} ${c.id}: ${c.msg}`);
      const msg = [
        `SVG audit for ${file}: ${a.fails} FAIL, ${a.warns} WARN.`,
        ...(a.info.container ? ['container: yes (avatar/icon tile: margin + knockout checks skipped, one group transform allowed)'] : []),
        ...findings,
        pngs.length ? `Rendered: ${pngs.join(', ')}. Read the PNG(s) to visually check the result (512px for detail, 32px for small-size legibility).` : `No render available${renderNote}.`,
      ].join('\n');
      process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: msg } }));
    }
  }
} catch (e) {
  process.stderr.write(`svg-postwrite: skipped (${String(e.message).slice(0, 100)})\n`);
}
process.exit(0);
