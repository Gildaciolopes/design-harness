// Static logo SVG audit. Returns { info, checks:[{level,id,msg}] }.
import { parseViewBox, rootTag, innerMarkup, estimateBBox } from './svg.mjs';

const COLOR_PROPS = 'fill|stroke|stop-color|flood-color|lighting-color';

function collectColors(svg) {
  const vals = [];
  const re1 = new RegExp(`(?<![\\w-])(${COLOR_PROPS})\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'g');
  const re2 = new RegExp(`(?<![\\w-])(${COLOR_PROPS})\\s*:\\s*([^;"'}]+)`, 'g');
  for (const m of svg.matchAll(re1)) vals.push({ prop: m[1], v: (m[2] ?? m[3]).trim() });
  for (const m of svg.matchAll(re2)) vals.push({ prop: m[1], v: m[2].trim() });
  return vals;
}

const normColor = (v) => {
  v = v.toLowerCase();
  return /^#[0-9a-f]{3}$/.test(v) ? '#' + [...v.slice(1)].map((c) => c + c).join('') : v;
};

export function auditSvg(svg, fileName = '') {
  const checks = [];
  const add = (level, id, msg) => checks.push({ level, id, msg });
  const root = rootTag(svg)?.attrs ?? {};
  const vb = parseViewBox(svg);
  const tags = {};
  for (const m of svg.matchAll(/<([a-zA-Z][\w:-]*)/g)) tags[m[1]] = (tags[m[1]] ?? 0) + 1;
  const has = (...names) => names.reduce((n, k) => n + (tags[k] ?? 0), 0);

  // ---- FAIL checks
  if (!vb) add('FAIL', 'viewbox', 'missing viewBox'); else add('PASS', 'viewbox', `viewBox ${vb.join(' ')}`);
  if (!vb && (root.width || root.height)) add('FAIL', 'size-no-viewbox', 'width/height set without viewBox (will not scale)');
  const nText = has('text', 'tspan');
  nText ? add('FAIL', 'text', `${nText} <text>/<tspan> element(s): outline text to paths`) : add('PASS', 'text', 'no live text');
  has('image') ? add('FAIL', 'image', `${has('image')} <image> element(s): raster embedded`) : add('PASS', 'image', 'no raster images');
  const unsafe = [];
  if (has('script')) unsafe.push('<script>');
  if (has('foreignObject')) unsafe.push('<foreignObject>');
  const ext = [...svg.matchAll(/(?:xlink:)?href\s*=\s*["']\s*([^"']+)/g)].map((m) => m[1]).filter((u) => !u.startsWith('#'));
  const cssExt = /url\(\s*["']?(?!#|data:)[^)]/i.test(svg);
  if (ext.length) unsafe.push(`external href (${ext.slice(0, 2).join(', ')})`);
  if (cssExt) unsafe.push('external url()');
  unsafe.length ? add('FAIL', 'unsafe', `contains ${unsafe.join(', ')}`) : add('PASS', 'unsafe', 'no script/foreignObject/external refs');

  // ---- WARN checks
  const colorVals = collectColors(svg);
  const strokes = colorVals.filter((c) => c.prop === 'stroke' && !/^none$/i.test(c.v));
  strokes.length ? add('WARN', 'stroke', `${strokes.length} stroke(s): final marks should be filled outlines`) : add('PASS', 'stroke', 'no strokes');
  const colors = [...new Set(colorVals.map((c) => normColor(c.v)).filter((v) => !/^(none|transparent|currentcolor|inherit|url\(.*)$/.test(v)))];
  colors.length > 6 ? add('WARN', 'colors', `${colors.length} distinct colors (>6): ${colors.join(', ')}`) : add('PASS', 'colors', `${colors.length} distinct color(s)`);
  // White/near-white fills on top of other colors = painted "fake" negative space: it vanishes in mono/reversed.
  const whiteish = colors.filter((v) => /^#(fff|ffffff|fefefe|fdfdfd|fafafa)$/.test(v) || v === 'white');
  whiteish.length && colors.length > whiteish.length
    ? add('WARN', 'knockout', `white fill(s) ${whiteish.join(', ')} used over other colors: real negative space should be holes (fill-rule="evenodd"), or it disappears in mono/reversed versions`)
    : add('PASS', 'knockout', 'no painted white knockouts');
  const grads = has('linearGradient', 'radialGradient'), filters = has('filter');
  grads || filters ? add('WARN', 'effects', `gradients: ${grads}, filters: ${filters} (logo should work flat)`) : add('PASS', 'effects', 'flat: no gradients/filters');
  if (vb && /symbol|icon/i.test(fileName) && Math.abs(vb[2] - vb[3]) > 0.01 * Math.max(vb[2], vb[3]))
    add('WARN', 'square', `symbol/icon file has non-square viewBox ${vb[2]}x${vb[3]}`);
  const dAttrs = [...svg.matchAll(/\sd\s*=\s*["']([^"']*)["']/g)].map((m) => m[1]);
  const cmds = dAttrs.reduce((n, d) => n + (d.match(/[a-zA-Z]/g)?.length ?? 0), 0);
  cmds > 200 ? add('WARN', 'complexity', `${cmds} path commands (>200)`) : add('PASS', 'complexity', `${cmds} path commands`);
  const longDec = dAttrs.some((d) => /\.\d{3,}/.test(d)) || /\b(?:x|y|cx|cy|r|width|height|points|viewBox)\s*=\s*["'][^"']*\.\d{3,}/.test(svg);
  longDec ? add('WARN', 'precision', 'numbers with >2 decimal places (run svgo / reduce precision)') : add('PASS', 'precision', 'precision <= 2 decimals');
  const nTr = (svg.match(/\stransform\s*=/g) ?? []).length;
  nTr ? add('WARN', 'transform', `${nTr} transform attribute(s): flatten into path data (bbox check ignores them)`) : add('PASS', 'transform', 'no transforms');

  // ---- bbox / margins
  const bbox = estimateBBox(svg);
  let margins = null;
  if (vb && bbox) {
    const [x, y, w, h] = vb;
    margins = { left: (bbox.minX - x) / w, right: (x + w - bbox.maxX) / w, top: (bbox.minY - y) / h, bottom: (y + h - bbox.maxY) / h };
    const worst = Math.min(...Object.values(margins));
    const pct = (v) => (v * 100).toFixed(1) + '%';
    worst < 0.04
      ? add('WARN', 'margin', `content within ${pct(worst)} of viewBox edge (<4%): L ${pct(margins.left)} R ${pct(margins.right)} T ${pct(margins.top)} B ${pct(margins.bottom)}`)
      : add('PASS', 'margin', `margins >= ${pct(worst)}`);
  } else add('PASS', 'margin', 'bbox not computable (skipped)');

  const info = { viewBox: vb, colors, elements: tags, bbox, margins, pathCommands: cmds };
  return { info, checks, fails: checks.filter((c) => c.level === 'FAIL').length, warns: checks.filter((c) => c.level === 'WARN').length };
}
