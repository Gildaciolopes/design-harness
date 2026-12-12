#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { writeFileSync } from 'node:fs';
import { readSvg, parseViewBox } from './lib/svg.mjs';
import { getPaper, shapesOf, itemOf, dOf, r2 } from './lib/compose.mjs';

const HELP = `
svg-bool.mjs <op> <a.svg> [b.svg] [--out out.svg] [--gap N --at Y --axis h|v --shift X] [--tight]

Boolean ops on SVG paths (paper.js). Paths are loaded with their own fill-rule
(nonzero for font glyphs, evenodd when the source says so). reorient is never used.
  unite      all paths of a (plus b if given) merged into one shape
  subtract   a minus b
  intersect  a and b
  cut        cut a gap of N units through a, centered at coordinate Y
             --axis h (default): horizontal band, gap between y=Y-N/2 and Y+N/2
             --axis v: vertical band at x=Y
             --shift X moves the upper (h) / left (v) part by X units
                       (h: along x; v: along y), like a split-flap line.
--tight   viewBox = result bounds (default: input viewBox, grown if the result leaves it)
--out     default: ./svg-bool.svg
Only <path>, rect, circle, ellipse, polygon are read; transform attributes are ignored.
Exit: 0 ok, 1 usage error, 2 crash.
`;

const spec = { strings: ['out', 'gap', 'at', 'axis', 'shift'], bools: ['tight'], defaults: { out: 'svg-bool.svg', axis: 'h' }, positionals: 2 };

// Merge all shapes of a file into one paper item.
function unionOf(shapes) {
  let acc = null;
  for (const s of shapes) {
    const it = itemOf(s.d, s.rule);
    acc = acc ? acc.unite(it) : it;
  }
  return acc;
}

cli(HELP, spec, ({ flags, pos }) => {
  const [op, fa, fb] = pos;
  if (!['unite', 'subtract', 'intersect', 'cut'].includes(op)) throw new UsageError(`unknown op: ${op}`);
  const P = getPaper();
  const warn = (m) => console.error(`warn: ${m}`);
  const svgA = readSvg(fa);
  const sa = shapesOf(svgA, warn);
  if (!sa.length) throw new UsageError(`no drawable shapes in ${fa}`);
  let sb = [];
  if (fb) sb = shapesOf(readSvg(fb), warn);
  if ((op === 'subtract' || op === 'intersect') && !sb.length) throw new UsageError(`${op} needs b.svg with shapes`);

  const a = unionOf(sa);
  let res;
  if (op === 'unite') res = sb.length ? a.unite(unionOf(sb)) : a;
  else if (op === 'subtract') res = a.subtract(unionOf(sb));
  else if (op === 'intersect') res = a.intersect(unionOf(sb));
  else {
    const gap = Number(flags.gap), at = Number(flags.at), shift = Number(flags.shift ?? 0);
    if (!(gap >= 0) || !Number.isFinite(at)) throw new UsageError('cut needs --gap N and --at Y');
    if (!['h', 'v'].includes(flags.axis)) throw new UsageError('--axis must be h or v');
    if (!Number.isFinite(shift)) throw new UsageError('--shift must be a number');
    const b = a.bounds, big = 1e5;
    const lo = at - gap / 2, hi = at + gap / 2;
    const rect = flags.axis === 'h'
      ? [new P.Rectangle(-big, -big, 2 * big, lo + big), new P.Rectangle(-big, hi, 2 * big, big - hi)]
      : [new P.Rectangle(-big, -big, lo + big, 2 * big), new P.Rectangle(hi, -big, big - hi, 2 * big)];
    const first = a.intersect(new P.Path.Rectangle(rect[0]));
    const second = a.intersect(new P.Path.Rectangle(rect[1]));
    if (shift) first.translate(flags.axis === 'h' ? new P.Point(shift, 0) : new P.Point(0, shift));
    // Disjoint parts: a plain compound path is enough, no boolean needed.
    res = new P.CompoundPath({ children: [...flat(first), ...flat(second)], fillRule: 'nonzero' });
    const [bl, bh] = flags.axis === 'h' ? [b.top, b.bottom] : [b.left, b.right];
    if (hi <= bl || lo >= bh) console.error('warn: --at/--gap band does not cross the shape; nothing was cut');
  }
  if (!res || res.isEmpty?.() || !res.bounds || res.bounds.width === 0) throw new UsageError('result is empty');

  const d = dOf(res);
  const needsEvenodd = sa.some((s) => s.rule === 'evenodd') || sb.some((s) => s.rule === 'evenodd');
  const fill = sa[0].fill;
  const bb = res.bounds;
  let vb = parseViewBox(svgA);
  if (flags.tight || !vb) {
    const pad = 0;
    vb = [bb.x - pad, bb.y - pad, bb.width + 2 * pad, bb.height + 2 * pad];
  } else {
    // grow to include result if it left the original viewBox (e.g. after --shift)
    const x1 = Math.min(vb[0], bb.x), y1 = Math.min(vb[1], bb.y);
    const x2 = Math.max(vb[0] + vb[2], bb.x + bb.width), y2 = Math.max(vb[1] + vb[3], bb.y + bb.height);
    if (x1 < vb[0] || y1 < vb[1] || x2 > vb[0] + vb[2] || y2 > vb[1] + vb[3]) console.error('warn: result left the input viewBox; viewBox grown');
    vb = [x1, y1, x2 - x1, y2 - y1];
  }
  const attrs = `${fill ? ` fill="${fill}"` : ''}${needsEvenodd ? ' fill-rule="evenodd"' : ''}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(r2).join(' ')}"><path${attrs} d="${d}"/></svg>\n`;
  writeFileSync(flags.out, svg);
  console.log(`wrote ${flags.out}`);
  console.log(`result bbox: x ${r2(bb.x)}..${r2(bb.x + bb.width)}  y ${r2(bb.y)}..${r2(bb.y + bb.height)}`);
});

// children paths of a Path/CompoundPath (cloned so they can be re-parented)
function flat(item) {
  if (!item) return [];
  const kids = item.children ? item.children : [item];
  return kids.map((k) => k.clone({ insert: false }));
}
