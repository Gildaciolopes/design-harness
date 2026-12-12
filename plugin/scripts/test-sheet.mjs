#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { readSvg, parseViewBox, innerMarkup, mono, prefixIds, renderPng, ensureDir } from './lib/svg.mjs';
import { writeFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';

const HELP = `
test-sheet.mjs <in.svg> [--out sheet.png] [--brand #hex] [--dark #111]

Builds ONE test-sheet SVG (1600px wide) and renders it to PNG; the sheet .svg is
saved next to the PNG. Rows: original / mono black / mono white on dark /
original + mono white on brand tile / on gray and on a busy checker.
Default --out: <svg dir>/_render/<base>.sheet.png
Exit: 0 ok, 1 usage error, 2 crash.
`;

const SIZES = [16, 24, 32, 48, 64, 128, 256];
const BIG = [32, 64, 128, 256];
const W = 1600, ROW = 330;
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

cli(HELP, { strings: ['out', 'brand', 'dark'], defaults: { brand: '#2f6fed', dark: '#111111' }, positionals: 1 }, ({ flags, pos }) => {
  const file = pos[0];
  const svg = readSvg(file);
  const vb = parseViewBox(svg);
  if (!vb) throw new UsageError('logo has no viewBox; fix it first (svg-audit.mjs)');
  for (const c of [flags.brand, flags.dark]) if (!/^#[0-9a-f]{3,8}$/i.test(c)) throw new UsageError(`bad color: ${c}`);
  const inner = innerMarkup(svg);
  const variants = { orig: inner, black: mono(inner, '#000000'), white: mono(inner, '#ffffff') };
  const [vx, vy, vw, vh] = vb;
  let copy = 0, fg = '#888';

  // One logo copy at a given size, bottom-aligned on the row baseline.
  const cell = (variant, size, x, baseY) => {
    const s = size / Math.max(vw, vh), w = vw * s, h = vh * s;
    const body = prefixIds(variants[variant], `c${copy++}-`);
    const wrap = variant === 'orig' ? body : `<g fill="${variant === 'black' ? '#000' : '#fff'}">${body}</g>`;
    return `<svg x="${x}" y="${baseY - size + (size - h)}" width="${w}" height="${h}" viewBox="${vx} ${vy} ${vw} ${vh}" overflow="hidden">${wrap}</svg>` +
      `<text x="${x}" y="${baseY + 18}" font-size="11" fill="${fg}" font-family="sans-serif">${size}px</text>`;
  };
  const rowCells = (items, startX, baseY, gap = 56) => {
    let x = startX, out = '';
    for (const [variant, size] of items) { out += cell(variant, size, x, baseY); x += size + gap; }
    return out;
  };

  const rows = [];
  const row = (i, label, bgFill, content, x = 0, w = W, ink = '#888') => {
    fg = ink;
    const y = 60 + i * ROW;
    rows.push(`<rect x="${x}" y="${y}" width="${w}" height="${ROW}" fill="${bgFill}"/>` +
      `<text x="${x + 24}" y="${y + 28}" font-size="14" font-family="sans-serif" fill="${ink}">${esc(label)}</text>` + content(y + 40 + 256));
  };
  row(0, '(a) original on white', '#ffffff', (b) => rowCells(SIZES.map((s) => ['orig', s]), 40, b));
  row(1, '(b) mono black on white', '#ffffff', (b) => rowCells(SIZES.map((s) => ['black', s]), 40, b));
  row(2, '(c) mono white on dark', flags.dark, (b) => rowCells(SIZES.map((s) => ['white', s]), 40, b), 0, W, '#bbb');
  row(3, `(d) original + mono white on brand ${flags.brand}`, flags.brand, (b) =>
    rowCells(BIG.map((s) => ['orig', s]), 40, b) + rowCells(BIG.map((s) => ['white', s]), 820, b), 0, W, '#fff');
  row(4, '(e) original on mid-gray', '#808080', (b) => rowCells(BIG.map((s) => ['orig', s]), 40, b), 0, W / 2, '#fff');
  fg = '#fff';
  rows.push(`<rect x="${W / 2}" y="${60 + 4 * ROW}" width="${W / 2}" height="${ROW}" fill="url(#sheet-checker)"/>` +
    `<text x="${W / 2 + 24}" y="${60 + 4 * ROW + 28}" font-size="14" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width="0.5">(e) original on busy checker</text>` +
    rowCells(BIG.map((s) => ['orig', s]), W / 2 + 40, 60 + 4 * ROW + 40 + 256));

  const H = 60 + 5 * ROW;
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><pattern id="sheet-checker" width="24" height="24" patternUnits="userSpaceOnUse">
<rect width="24" height="24" fill="#e9c46a"/><rect width="12" height="12" fill="#264653"/><rect x="12" y="12" width="12" height="12" fill="#e76f51"/><rect x="12" width="12" height="12" fill="#2a9d8f"/></pattern></defs>
<rect width="${W}" height="${H}" fill="#f4f4f4"/>
<text x="24" y="38" font-size="20" font-family="sans-serif" fill="#222">${esc(basename(file))} - test sheet</text>
${rows.join('\n')}
</svg>
`;
  const base = basename(file, extname(file));
  const png = flags.out ?? join(dirname(file), '_render', `${base}.sheet.png`);
  const svgOut = png.replace(/\.png$/i, '') + '.svg';
  ensureDir(dirname(png));
  writeFileSync(svgOut, sheet);
  renderPng(svgOut, png, W);
  console.log(`${svgOut}\n${png} (${statSync(png).size} bytes)`);
});
