// Shared SVG composition helpers: paper.js geometry on plain path data, layer builders, avatar.
// paper runs in plain node (no jsdom): paper.setup([w, h]) is enough for path math.
import { createRequire } from 'node:module';
import { parseAttrs, rootTag, innerMarkup, parseViewBox, mono, prefixIds, fitOptical } from './svg.mjs';

const require = createRequire(import.meta.url);
let _paper = null;
export function getPaper() {
  if (!_paper) { _paper = require('paper'); _paper.setup([1000, 1000]); }
  return _paper;
}

export const r2 = (n) => +(+n).toFixed(2);

// ---- reading shapes: [{ d, rule, fill }] in document order. Transforms are not applied (warned).
export function shapesOf(svg, warn = () => {}) {
  const P = getPaper();
  const root = rootTag(svg);
  const out = [];
  const stack = [{ rule: root?.attrs['fill-rule'] ?? 'nonzero', fill: root?.attrs.fill }];
  let skip = 0, warned = false;
  const body = innerMarkup(svg);
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w:-]*)\b([^>]*?)(\/?)>/g)) {
    const [, close, tag0, attrStr, self] = m;
    const tag = tag0.toLowerCase();
    if (/^(defs|clippath|mask|symbol|pattern|marker|style|metadata|title|desc)$/.test(tag)) {
      if (!self) skip += close ? -1 : 1;
      continue;
    }
    if (skip > 0) continue;
    if (tag === 'g') {
      if (close) { if (stack.length > 1) stack.pop(); continue; }
      const a = parseAttrs(attrStr), top = stack.at(-1);
      if (a.transform && !warned) { warn('transform attribute ignored (flatten the SVG first)'); warned = true; }
      if (!self) stack.push({ rule: a['fill-rule'] ?? top.rule, fill: a.fill ?? top.fill });
      continue;
    }
    if (close) continue;
    const a = parseAttrs(attrStr), top = stack.at(-1), g = (k) => parseFloat(a[k] ?? '0') || 0;
    if (a.transform && !warned) { warn('transform attribute ignored (flatten the SVG first)'); warned = true; }
    let d = null;
    if (tag === 'path') d = a.d;
    else if (tag === 'rect') d = new P.Path.Rectangle(new P.Rectangle(g('x'), g('y'), g('width'), g('height'))).getPathData(null, 4);
    else if (tag === 'circle') d = new P.Path.Circle(new P.Point(g('cx'), g('cy')), g('r')).getPathData(null, 4);
    else if (tag === 'ellipse') d = new P.Path.Ellipse({ center: [g('cx'), g('cy')], radius: [g('rx'), g('ry')] }).getPathData(null, 4);
    else if (tag === 'polygon' && a.points) {
      const v = a.points.trim().split(/[\s,]+/).map(Number);
      d = 'M' + v.map((n, i) => (i % 2 ? ` ${n}` : (i ? ` L${n}` : `${n}`))).join('') + 'Z';
    }
    if (!d) continue;
    out.push({ d, rule: a['fill-rule'] ?? top.rule, fill: a.fill ?? top.fill });
  }
  return out;
}

// paper item from path data (CompoundPath so multi-contour data works)
export function itemOf(d, rule = 'nonzero') {
  const P = getPaper();
  const it = new P.CompoundPath(d);
  it.fillRule = rule;
  return it;
}

export function dOf(item) { return item.getPathData(null, 2); }

// Tight bounds of path data shapes (paper computes exact curve extrema).
export function boundsOfShapes(shapes) {
  let b = null;
  for (const s of shapes) {
    const r = itemOf(s.d, s.rule).bounds;
    b = b ? b.unite(r) : r;
  }
  if (!b) throw new Error('no drawable shapes found');
  return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.x + b.width, bottom: b.y + b.height, cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
}

// Scale (about origin) then translate every shape. Returns new shapes with transformed d.
export function placeShapes(shapes, { scale = 1, dx = 0, dy = 0 }) {
  const P = getPaper();
  return shapes.map((s) => {
    const it = itemOf(s.d, s.rule);
    it.scale(scale, new P.Point(0, 0));
    it.translate(new P.Point(dx, dy));
    return { ...s, d: dOf(it) };
  });
}

// One layer element. Single shape or same-rule shapes -> one <path id>; mixed rules -> <g id> of paths.
export function layer(id, shapes) {
  const rules = new Set(shapes.map((s) => s.rule));
  const rule = (r) => (r === 'evenodd' ? ' fill-rule="evenodd"' : '');
  if (rules.size === 1) {
    const r = [...rules][0];
    return `<path id="${id}"${rule(r)} d="${shapes.map((s) => s.d).join(' ')}"/>`;
  }
  return `<g id="${id}">${shapes.map((s) => `<path${rule(s.rule)} d="${s.d}"/>`).join('')}</g>`;
}

export function svgDoc(viewBox, inner, extra = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.map(r2).join(' ')}"${extra}>${inner}</svg>\n`;
}

// Markup of an svg file's body with shapes recolored (mono) when `color` is given.
export function bodyOf(svg, color) {
  const inner = innerMarkup(svg).replace(/<(title|desc)\b[\s\S]*?<\/\1>/gi, '');
  return color ? mono(inner, color) : inner;
}

let _uid = 0;
// Circular avatar: the DRAWN symbol (measured, not its viewBox) scaled so its longest side is
// `scale` x the diameter, optically centered (see measureArt). nudge / nudgeY are extra manual
// shifts in avatar units (0 by default: measure first, nudge only after looking at the render).
export function avatar(symbolSvg, { bg = '#000', scale = 0.62, nudge = 0, fg = null, nudgeY = 0 } = {}) {
  const p = fitOptical(symbolSvg, { cx: 50 + nudge, cy: 50 + nudgeY, size: 100 * scale });
  const inner = prefixIds(bodyOf(symbolSvg, fg), `av${_uid++}-`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${bg}"/>` +
    `<svg x="${r2(p.x)}" y="${r2(p.y)}" width="${r2(p.width)}" height="${r2(p.height)}" viewBox="${p.vb.join(' ')}" overflow="visible">${inner}</svg></svg>`;
}

// Square app-icon tile: the drawn symbol optically centered in a full-bleed 100x100 square of `bg`,
// its longest side = `scale` x the side. The platform mask (iOS rounded square, Android adaptive
// circle) is applied by the caller. `scale` is relative to this full-bleed square (the whole 108 dp
// layer for Android), not to the visible mask. Android adaptive: longest side <= 66/108 ~ 61 % of the
// 108 dp layer (the safe zone), i.e. scale <= 0.61.
export function appIcon(symbolSvg, { bg = '#000', scale = 0.56, fg = null } = {}) {
  const p = fitOptical(symbolSvg, { cx: 50, cy: 50, size: 100 * scale });
  const inner = prefixIds(bodyOf(symbolSvg, fg), `ai${_uid++}-`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/>` +
    `<svg x="${r2(p.x)}" y="${r2(p.y)}" width="${r2(p.width)}" height="${r2(p.height)}" viewBox="${p.vb.join(' ')}" overflow="visible">${inner}</svg></svg>`;
}
