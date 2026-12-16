#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { writeFileSync } from 'node:fs';
import { readSvg, measureArt } from './lib/svg.mjs';
import { shapesOf, boundsOfShapes, placeShapes, layer, svgDoc } from './lib/compose.mjs';

const HELP = `
lockup.mjs --symbol s.svg --word w.svg --out out.svg [--mode side|inline|stacked] [--ratio 1.25] [--gap 0.38]
           [--align optical|center|baseline|line:<y_symbol>:<y_word>] [--cap N] [--color #hex]
           [--rest rest.svg --lsb N --rsb N --cap N]   (inline mode)

Layered lockup, no booleans: <g fill=color><path id="symbol" fill-rule="evenodd"/><path id="wordmark"/></g>.
Word paths keep nonzero. Padding around the result = 12% of the word height.
  side      symbol left of the word. symbol height = ratio x word bbox height; gap x word height between them.
            --align optical (default): the symbol's optical point (halfway between its drawn bbox center and
            its center of mass) sits on the middle of the cap height | center (bbox centers) | baseline
            (bottoms equal) | line:<ys>:<yw> (symbol y ys lands on word y yw, each in its own coordinates).
            Cap height for optical, in word units (baseline y=0): --cap N, else the data-cap-height that
            text-outline.mjs writes on its SVG (font OS/2 sCapHeight), else the bbox middle with a WARN.
            The method used is printed. Size: pick --ratio so the symbol's BODY (not hangers, dots, antennas) is about 1.0-1.2x the cap
            height; the output prints both. Then look at the render.
  stacked   symbol centered above the word, symbol height = ratio x word height, gap x word height below it.
  inline    symbol replaces the first letter. --rest is the word WITHOUT its first letter (text-outline.mjs
            output, baseline y=0). symbol height = ratio x --cap, bottom on baseline, left edge at --lsb;
            rest bbox starts at symbol right + --rsb. --word is not needed.
Defaults: --mode side, --ratio 1.25, --gap 0.38, --color currentColor.
Exit: 0 ok, 1 usage error, 2 crash.
`;

const num = (v, name) => { const n = Number(v); if (!Number.isFinite(n)) throw new UsageError(`--${name} must be a number`); return n; };

// a stroke only counts when painted: stroke attr/style not none/transparent, or a positive stroke-width next to one
function paintedStroke(src) {
  const bad = (v) => v != null && !/^\s*(none|transparent)\s*$/i.test(v);
  for (const m of src.matchAll(/<[a-zA-Z][^>]*>/g)) {
    const tag = m[0];
    const style = (tag.match(/\bstyle\s*=\s*"([^"]*)"/) ?? [])[1] ?? '';
    const attr = (tag.replace(/\bstyle\s*=\s*"[^"]*"/, '').match(/\bstroke\s*=\s*"([^"]*)"/) ?? [])[1];
    const st = (style.match(/(?:^|;)\s*stroke\s*:\s*([^;]+)/) ?? [])[1];
    if (bad(st) || (st == null && bad(attr))) return true;
  }
  return false;
}

cli(HELP, { strings: ['symbol', 'word', 'out', 'mode', 'ratio', 'gap', 'align', 'color', 'rest', 'lsb', 'rsb', 'cap'],
  defaults: { mode: 'side', ratio: '1.25', gap: '0.38', align: 'optical', color: 'currentColor', out: 'lockup.svg' } }, ({ flags }) => {
  const warn = (m) => console.error(`warn: ${m}`);
  const mode = flags.mode;
  if (!['side', 'inline', 'stacked'].includes(mode)) throw new UsageError('--mode must be side, inline or stacked');
  if (!flags.symbol) throw new UsageError('--symbol is required');
  const ratio = num(flags.ratio, 'ratio'), gap = num(flags.gap, 'gap');
  if (!(ratio > 0)) throw new UsageError('--ratio must be > 0');
  const symSrc = readSvg(flags.symbol);
  // lockups are built from fills: a stroke-only path would come out as a filled blob
  if (paintedStroke(symSrc))
    throw new UsageError('symbol uses strokes: outline them into filled paths first (logo-svg: fills, not strokes); a stroked arc would turn into a solid shape here');
  const sym = shapesOf(symSrc, warn);
  if (!sym.length) throw new UsageError('no drawable shapes in symbol');
  const sb = boundsOfShapes(sym);
  // symbol layer always evenodd per spec (source rules are kept when they differ)
  let word, wb, symP, wordP, wh;

  if (mode === 'inline') {
    for (const k of ['rest', 'lsb', 'rsb', 'cap']) if (flags[k] == null) throw new UsageError(`inline mode needs --${k}`);
    word = shapesOf(readSvg(flags.rest), warn);
    if (!word.length) throw new UsageError('no drawable shapes in --rest');
    wb = boundsOfShapes(word);
    const lsb = num(flags.lsb, 'lsb'), rsb = num(flags.rsb, 'rsb'), cap = num(flags.cap, 'cap');
    if (!(cap > 0)) throw new UsageError('--cap must be > 0');
    wh = wb.h;
    const s = (ratio * cap) / sb.h;
    symP = placeShapes(sym, { scale: s, dx: lsb - sb.x * s, dy: 0 - sb.bottom * s });
    const symRight = lsb + sb.w * s;
    wordP = placeShapes(word, { dx: symRight + rsb - wb.x, dy: 0 });
  } else {
    if (!flags.word) throw new UsageError('--word is required');
    word = shapesOf(readSvg(flags.word), warn);
    if (!word.length) throw new UsageError('no drawable shapes in word');
    wb = boundsOfShapes(word);
    wh = wb.h;
    const s = (ratio * wh) / sb.h, symW = sb.w * s, symH = sb.h * s;
    if (mode === 'side') {
      const x = 0, wx = x + symW + gap * wh;
      let symTop;
      const al = flags.align;
      // cap middle (optical): --cap, else data-cap-height from text-outline.mjs, else bbox middle (WARN).
      // Baseline is y=0 in text-outline words, so the cap middle is -cap/2 in y-down coordinates.
      let capMid = wb.cy, capMethod = 'bbox middle';
      if (al === 'optical') {
        const wsrc = readSvg(flags.word);
        const metaCap = Number((wsrc.match(/data-cap-height="([\d.]+)"/) ?? [])[1]);
        const capFlag = flags.cap != null ? num(flags.cap, 'cap') : null;
        if (capFlag != null && !(capFlag > 0)) throw new UsageError('--cap must be > 0');
        if (capFlag) { capMid = -capFlag / 2; capMethod = `--cap ${capFlag} (baseline y=0)`; }
        else if (metaCap > 0) { capMid = -metaCap / 2; capMethod = `data-cap-height ${metaCap} from text-outline (baseline y=0)`; }
        else warn('optical align: no --cap and no data-cap-height in the word file; falling back to the word bbox middle (descenders/ascenders skew it). Pass --cap <cap height in word units>.');
        console.log(`optical cap middle: ${capMethod}`);
      }
      if (al === 'optical') {
        // optical point of the drawn symbol (halfway bbox center / center of mass, measured from
        // pixels) on the cap-height middle: a light appendage (hanger, dot, antenna) no longer
        // drags the heavy body off the letters.
        const m = measureArt(readSvg(flags.symbol));
        symTop = capMid - (m.optical.y - sb.y) * s;
      } else if (al === 'center') symTop = wb.cy - symH / 2;
      else if (al === 'baseline') symTop = wb.bottom - symH;
      else if (/^line:/.test(al)) {
        const [, ys, yw] = al.split(':');
        if (!Number.isFinite(+ys) || !Number.isFinite(+yw) || ys === '' || yw === '') throw new UsageError('--align line:<y_symbol>:<y_word>');
        symTop = +yw - (+ys - sb.y) * s;
      } else throw new UsageError('--align must be optical, center, baseline or line:<ys>:<yw>');
      symP = placeShapes(sym, { scale: s, dx: x - sb.x * s, dy: symTop - sb.y * s });
      wordP = placeShapes(word, { dx: wx - wb.x, dy: 0 });
    } else {
      // stacked: word keeps its place, symbol centered above it
      const symTop = wb.y - gap * wh - symH;
      symP = placeShapes(sym, { scale: s, dx: wb.cx - symW / 2 - sb.x * s, dy: symTop - sb.y * s });
      wordP = word;
    }
  }

  const all = [...symP, ...wordP];
  const ab = boundsOfShapes(all);
  const pad = 0.12 * wh;
  const vb = [ab.x - pad, ab.y - pad, ab.w + 2 * pad, ab.h + 2 * pad];
  const inner = `<g fill="${flags.color}">${layer('symbol', symP.map((s) => ({ ...s, rule: s.rule })))}${layer('wordmark', wordP)}</g>`;
  writeFileSync(flags.out, svgDoc(vb, inner));
  const f = (n) => +n.toFixed(2);
  console.log(`wrote ${flags.out}`);
  console.log(`mode ${mode}: viewBox ${vb.map(f).join(' ')}  symbol ${f(boundsOfShapes(symP).h)} tall, word ${f(wh)} tall, gap ${f(gap * wh)}`);
});
