// Shared SVG helpers: reading, mono recolor, id prefixing, bbox, resvg rendering.
import { readFileSync, existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { UsageError } from './cli.mjs';

const ENV = { ...process.env, PATH: `${process.env.PATH ?? ''}:/opt/homebrew/bin:/usr/local/bin` };

export function readSvg(file) {
  if (!existsSync(file)) throw new UsageError(`file not found: ${file}`);
  const s = readFileSync(file, 'utf8');
  if (!/<svg[\s>]/i.test(s)) throw new UsageError(`not an SVG: ${file}`);
  return s;
}

export function ensureDir(d) { mkdirSync(d, { recursive: true }); }

export function run(cmd, args, opts = {}) {
  try {
    return execFileSync(cmd, args, { env: ENV, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', ...opts });
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error(`required tool not found on PATH: ${cmd}`);
    throw new Error(`${cmd} failed: ${(e.stderr || e.message).toString().trim()}`);
  }
}

export function renderPng(svgFile, pngFile, width, bg = 'transparent', timeout = 20000) {
  const args = ['-w', String(width)];
  if (bg && bg !== 'transparent') args.push('--background', bg);
  run('resvg', [...args, svgFile, pngFile], { timeout });
}

export function parseAttrs(str) {
  const out = {};
  for (const m of str.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) out[m[1]] = m[2] ?? m[3];
  return out;
}

export function rootTag(svg) {
  const m = svg.match(/<svg\b([^>]*)>/i);
  return m ? { attrs: parseAttrs(m[1]), end: m.index + m[0].length } : null;
}

export function parseViewBox(svg) {
  const vb = rootTag(svg)?.attrs.viewBox;
  if (!vb) return null;
  const n = vb.trim().split(/[\s,]+/).map(Number);
  return n.length === 4 && n.every(Number.isFinite) ? n : null;
}

export function innerMarkup(svg) {
  const r = rootTag(svg);
  if (!r) return '';
  return svg.slice(r.end, svg.lastIndexOf('</svg>')).trim();
}

// Replace every fill/stroke color (attributes + style declarations) with `color`; keep none.
export function mono(markup, color) {
  const keep = (v) => /^\s*(none|transparent)\s*$/i.test(v);
  return markup
    .replace(/(?<![\w-])(fill|stroke)(\s*=\s*)(["'])(.*?)\3/g, (m, p, eq, q, v) =>
      keep(v) ? m : `${p}${eq}${q}${color}${q}`)
    .replace(/(?<![\w-])(fill|stroke)(\s*:\s*)([^;"'}]+)/g, (m, p, c, v) =>
      keep(v) ? m : `${p}${c}${color}`);
}

// Full mono SVG file text. Wrapper <g fill> colors elements that rely on the default black fill.
export function monoSvg(svg, color) {
  const vb = parseViewBox(svg);
  const root = rootTag(svg).attrs;
  const attrs = vb ? `viewBox="${vb.join(' ')}"` : '';
  const wh = ['width', 'height'].filter((k) => root[k]).map((k) => ` ${k}="${root[k]}"`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ${attrs}${wh}><g fill="${color}">${mono(innerMarkup(svg), color)}</g></svg>\n`;
}

// Pad viewBox to a centered square (no markup change).
export function squareSvg(svg) {
  const vb = parseViewBox(svg);
  if (!vb) throw new UsageError('logo has no viewBox; cannot square it');
  const [x, y, w, h] = vb;
  const s = Math.max(w, h);
  const nvb = [x - (s - w) / 2, y - (s - h) / 2, s, s].map((n) => +n.toFixed(4)).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${nvb}">${innerMarkup(svg)}</svg>\n`;
}

// Prefix ids and their references so several copies can live in one document.
export function prefixIds(markup, prefix) {
  return markup
    .replace(/\bid\s*=\s*(["'])(.*?)\1/g, (m, q, id) => `id=${q}${prefix}${id}${q}`)
    .replace(/url\(\s*(["']?)#([^)"']+)\1\s*\)/g, (m, q, id) => `url(${q}#${prefix}${id}${q})`)
    .replace(/(href\s*=\s*)(["'])#(.*?)\2/g, (m, a, q, id) => `${a}${q}#${prefix}${id}${q}`);
}

// ---- bbox (approximate: curves via control points, arcs via end points, transforms ignored)
export function pathPoints(d) {
  const num = /[\s,]*([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?)/y;
  let p = 0;
  const n = () => { num.lastIndex = p; const m = num.exec(d); if (!m) return null; p = num.lastIndex; return +m[1]; };
  const flag = () => { while (/[\s,]/.test(d[p] ?? '')) p++; const c = d[p]; if (c === '0' || c === '1') { p++; return +c; } return null; };
  const argc = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  const pts = [];
  let cmd = '', x = 0, y = 0, sx = 0, sy = 0;
  for (;;) {
    while (/[\s,]/.test(d[p] ?? '')) p++;
    if (p >= d.length) break;
    if (/[a-zA-Z]/.test(d[p])) cmd = d[p++];
    else if (!cmd || /z/i.test(cmd)) break;
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (!(C in argc)) break;
    if (C === 'Z') { x = sx; y = sy; continue; }
    const a = [];
    for (let i = 0; i < argc[C]; i++) a.push(C === 'A' && (i === 3 || i === 4) ? flag() : n());
    if (a.some((v) => v === null)) break;
    const ox = rel ? x : 0, oy = rel ? y : 0;
    const pair = (i) => pts.push([a[i] + ox, a[i + 1] + oy]);
    if (C === 'H') x = a[0] + ox;
    else if (C === 'V') y = a[0] + oy;
    else {
      if (C === 'C') { pair(0); pair(2); }
      if (C === 'S' || C === 'Q') pair(0);
      const e = argc[C] - 2;
      x = a[e] + ox; y = a[e + 1] + oy;
    }
    pts.push([x, y]);
    if (C === 'M') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
  }
  return pts;
}

export function estimateBBox(svg) {
  const body = innerMarkup(svg).replace(/<(defs|clipPath|mask|symbol|pattern|marker|style|metadata)\b[\s\S]*?<\/\1>/gi, '');
  const pts = [];
  const nums = (s) => (s ?? '').split(/[\s,]+/).filter(Boolean).map(Number);
  for (const m of body.matchAll(/<(path|rect|circle|ellipse|line|polygon|polyline)\b([^>]*)>/gi)) {
    const t = m[1].toLowerCase(), a = parseAttrs(m[2]), g = (k) => parseFloat(a[k] ?? '0') || 0;
    if (t === 'path' && a.d) pts.push(...pathPoints(a.d));
    else if (t === 'rect') pts.push([g('x'), g('y')], [g('x') + g('width'), g('y') + g('height')]);
    else if (t === 'circle') pts.push([g('cx') - g('r'), g('cy') - g('r')], [g('cx') + g('r'), g('cy') + g('r')]);
    else if (t === 'ellipse') pts.push([g('cx') - g('rx'), g('cy') - g('ry')], [g('cx') + g('rx'), g('cy') + g('ry')]);
    else if (t === 'line') pts.push([g('x1'), g('y1')], [g('x2'), g('y2')]);
    else { const v = nums(a.points); for (let i = 0; i + 1 < v.length; i += 2) pts.push([v[i], v[i + 1]]); }
  }
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

// ---- measuring the drawn artwork (not the viewBox) ----
// Renders the SVG with resvg and reads its alpha channel through ImageMagick, so it works for any
// SVG (strokes, evenodd holes, transforms). Returns, in viewBox units:
//   bbox      tight box of the painted pixels
//   centroid  alpha-weighted center of mass (where the eye feels the weight)
//   optical   the point to center on: halfway between bbox center and centroid. Pure bbox centering
//             makes a "C" or a symbol with a light appendage (a hanger, a dot) look off; pure mass
//             centering over-corrects. Halfway is the usual optical compromise; check the render.
const _measureCache = new Map();
export function measureArt(svg, { px = 512 } = {}) {
  if (_measureCache.has(svg)) return _measureCache.get(svg);
  const vb = parseViewBox(svg);
  if (!vb) throw new UsageError('measureArt needs an SVG with a viewBox');
  const dir = mkdtempSync(join(tmpdir(), 'measure-'));
  try {
    const f = join(dir, 'a.svg'), png = join(dir, 'a.png');
    writeFileSync(f, svg);
    const w = px, h = Math.max(1, Math.round((px * vb[3]) / vb[2]));
    run('resvg', ['-w', String(w), '-h', String(h), f, png], { timeout: 20000 });
    const raw = execFileSync('magick', [png, '-alpha', 'extract', '-depth', '8', 'gray:-'], { env: ENV, maxBuffer: 64 * 1024 * 1024 });
    let sum = 0, sx = 0, sy = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = raw[y * w + x];
      if (a < 8) continue;
      sum += a; sx += a * (x + 0.5); sy += a * (y + 0.5);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (!sum) throw new UsageError('measureArt: the SVG paints nothing');
    const kx = vb[2] / w, ky = vb[3] / h;
    const bbox = { x: vb[0] + x0 * kx, y: vb[1] + y0 * ky, w: (x1 - x0 + 1) * kx, h: (y1 - y0 + 1) * ky };
    const centroid = { x: vb[0] + (sx / sum) * kx, y: vb[1] + (sy / sum) * ky };
    const bc = { x: bbox.x + bbox.w / 2, y: bbox.y + bbox.h / 2 };
    const out = { vb, bbox, centroid, optical: { x: (bc.x + centroid.x) / 2, y: (bc.y + centroid.y) / 2 } };
    _measureCache.set(svg, out);
    return out;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// Placement of an artwork inside a box: scale so the drawn bbox's longest side = `size`, and put the
// optical point at (cx, cy). Returns x/y/width/height for a nested <svg viewBox="vb">.
export function fitOptical(svg, { cx, cy, size }) {
  const m = measureArt(svg);
  const s = size / Math.max(m.bbox.w, m.bbox.h);
  return { x: cx - (m.optical.x - m.vb[0]) * s, y: cy - (m.optical.y - m.vb[1]) * s, width: m.vb[2] * s, height: m.vb[3] * s, vb: m.vb, m };
}
