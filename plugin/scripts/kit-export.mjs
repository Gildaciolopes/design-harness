#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { readSvg, parseViewBox, rootTag, monoSvg, squareSvg, renderPng, ensureDir, run } from './lib/svg.mjs';
import { writeFileSync, readFileSync, statSync, rmSync } from 'node:fs';
import { detectContainer } from './lib/audit.mjs';
import { basename } from 'node:path';
import { join } from 'node:path';

const HELP = `
kit-export.mjs <logo.svg> [--out brand/kit] [--name brand]

Exports a logo kit into --out:
  <name>.min.svg (svgo multipass, viewBox kept), <name>-mono-black.svg, <name>-mono-white.svg,
  png/ (512 and 1024 for each), favicon-<name>/ (favicon.ico 16/32/48, apple-touch-icon.png 180,
  icon-192.png, icon-512.png, from the logo padded to a centered square; intermediates removed).
  Container files (avatar/icon tiles, see svg-audit) skip the mono-black/white variants
  (they would become a flat disc).
Needs svgo, resvg and magick on PATH. Exit: 0 ok, 1 usage error, 2 crash.
`;

cli(HELP, { strings: ['out', 'name'], defaults: { out: 'brand/kit', name: 'brand' }, positionals: 1 }, ({ flags, pos }) => {
  const src = readSvg(pos[0]);
  const vb = parseViewBox(src);
  if (!vb) throw new UsageError('logo has no viewBox; fix it first (svg-audit.mjs)');
  const { out, name } = flags;
  const png = join(out, 'png'), fav = join(out, `favicon-${name}`);
  [out, png, fav].forEach(ensureDir);
  const made = [];
  const write = (f, data) => { writeFileSync(f, data); made.push(f); };

  // minified (svgo may drop viewBox on some versions: re-inject if so)
  const min = join(out, `${name}.min.svg`);
  run('svgo', ['--multipass', '-i', pos[0], '-o', min], { timeout: 30000 });
  let minText = readFileSync(min, 'utf8');
  if (!rootTag(minText)?.attrs.viewBox) {
    minText = minText.replace(/<svg\b/, `<svg viewBox="${vb.join(' ')}"`);
    writeFileSync(min, minText);
  }
  made.push(min);

  const variants = { [name]: [min, null] };
  const cont = detectContainer(src, basename(pos[0]));
  if (cont.container) console.log(`container file (${cont.reason}): skipping mono-black/mono-white (they would be a flat disc)`);
  else {
    variants[`${name}-mono-black`] = [join(out, `${name}-mono-black.svg`), '#000000'];
    variants[`${name}-mono-white`] = [join(out, `${name}-mono-white.svg`), '#ffffff'];
  }
  for (const [base, [file, color]] of Object.entries(variants)) {
    if (color) write(file, monoSvg(minText, color));
    for (const n of [512, 1024]) { const f = join(png, `${base}@${n}.png`); renderPng(file, f, n); made.push(f); }
  }

  // favicon set from the centered square version
  const sq = join(fav, 'square.svg');
  write(sq, squareSvg(minText));
  const pngAt = (n, f, bg) => { renderPng(sq, join(fav, f), n, bg); made.push(join(fav, f)); };
  for (const n of [16, 32, 48]) pngAt(n, `favicon-${n}.png`);
  pngAt(180, 'apple-touch-icon.png', '#ffffff');
  pngAt(192, 'icon-192.png');
  pngAt(512, 'icon-512.png');
  const ico = join(fav, 'favicon.ico');
  run('magick', [16, 32, 48].map((n) => join(fav, `favicon-${n}.png`)).concat(ico));
  made.push(ico);
  for (const f of [...[16, 32, 48].map((n) => join(fav, `favicon-${n}.png`)), sq]) {
    rmSync(f, { force: true });
    made.splice(made.indexOf(f), 1);
  }

  for (const f of made) console.log(`${f} (${statSync(f).size} bytes)`);
});
