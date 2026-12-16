#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import opentype from 'opentype.js';

const HELP = `
text-outline.mjs --font <file.ttf|otf|woff> --text "yoko" [--size 200] [--tracking 0] [--out out.svg]

Converts text to one outlined <path> (fill currentColor) with a tight viewBox.
--tracking is in 1/1000 em. woff2 is not supported (use ttf/otf/woff).
Default --out: ./text-outline.svg
Exit: 0 ok, 1 usage error, 2 crash.
`;

cli(HELP, { strings: ['font', 'text', 'size', 'tracking', 'out'], defaults: { size: '200', tracking: '0', out: 'text-outline.svg' } }, ({ flags }) => {
  if (!flags.font || flags.text == null) throw new UsageError('--font and --text are required');
  if (!existsSync(flags.font)) throw new UsageError(`font not found: ${flags.font}`);
  if (/\.woff2$/i.test(flags.font)) throw new UsageError('woff2 unsupported; use ttf/otf/woff');
  const size = Number(flags.size), tracking = Number(flags.tracking);
  if (!(size > 0) || !Number.isFinite(tracking)) throw new UsageError('--size must be > 0 and --tracking a number');

  const buf = readFileSync(flags.font);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  // Manual layout (no GSUB shaping: opentype.js crashes on some fonts, and logos want plain glyphs).
  const scale = size / font.unitsPerEm;
  const path = new opentype.Path();
  let x = 0, prev = null;
  for (const ch of flags.text) {
    const g = font.charToGlyph(ch);
    if (prev) { try { x += (font.getKerningValue(prev, g) || 0) * scale; } catch { /* no kerning */ } }
    path.extend(g.getPath(x, 0, size));
    x += (g.advanceWidth ?? 0) * scale + (tracking / 1000) * size;
    prev = g;
  }
  const bb = path.getBoundingBox();
  if (!Number.isFinite(bb.x1) || bb.x2 <= bb.x1) throw new UsageError('no visible glyphs for that text in this font');
  const advance = x;

  const pad = size * 0.06;
  const f = (n) => +n.toFixed(2);
  const vb = [bb.x1 - pad, bb.y1 - pad, bb.x2 - bb.x1 + 2 * pad, bb.y2 - bb.y1 + 2 * pad].map(f);
  const capUnits = font.tables.os2?.sCapHeight;
  const capH = capUnits > 0 ? f(capUnits * scale) : null; // lockup.mjs --align optical reads this
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"${capH ? ` data-cap-height="${capH}"` : ''}><path fill="currentColor" d="${path.toPathData(2)}"/></svg>\n`;
  writeFileSync(flags.out, svg);
  console.log(`wrote ${flags.out}`);
  console.log(`advance width: ${f(advance)} (${f(advance / size)} em)`);
  console.log(`bbox: x ${f(bb.x1)}..${f(bb.x2)}  y ${f(bb.y1)}..${f(bb.y2)}  (${f(bb.x2 - bb.x1)} x ${f(bb.y2 - bb.y1)}, baseline y=0)`);
  if (capH) console.log(`cap height: ${capH} (data-cap-height on the svg)`);
});
