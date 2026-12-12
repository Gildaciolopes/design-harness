#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { ensureDir, renderPng } from './lib/svg.mjs';
import { parse, converter, formatHex, clampChroma, wcagContrast } from 'culori';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HELP = `
palette.mjs --base #hex [--mode golden|analogous|complementary|split|triad|tetrad|mono] [--out dir] [--name brand]
            [--scheme brand-led|ink-accent] [--roles "60=surface,30=dark,10=primary"] [--ink #hex]

Builds roles (primary, accent, light, dark, neutral), 11-step OKLCH ramps
(50,100..900,950) for primary and neutral, a 60-30-10 suggestion and a WCAG 2
contrast table. Writes <name>.palette.json, .tokens.css, .swatches.svg, .swatches.png
into --out (default ./brand/). Default mode: golden.
  golden: accent = hue-137.5 (HSB brightness 95), light = sat*0.382 & brightness 81,
          dark = brightness*0.382 (HSV). Other modes rotate hue in OKLCH.
  mono: accent = same hue, OKLCH lightness +-0.25 (toward the side with better contrast on surface).
--scheme brand-led (default): 60 surface / 30 primary / 10 accent.
--scheme ink-accent (brands that are mostly ink + one signal color): 60 surface / 30 dark / 10 primary.
--roles overrides the allocation explicitly: share=role pairs summing to 100; roles are
  surface, primary, accent, light, dark, neutral.
--ink #hex sets the dark role explicitly instead of deriving it.
Contrast table also lists roles with < 3:1 on surface as "never use as text on light".
Exit: 0 ok, 1 usage error, 2 crash.
`;

const MODES = {
  analogous: [30, -30], complementary: [180], split: [150, 210],
  triad: [120, 240], tetrad: [90, 180, 270], mono: [],
};
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHTNESS = [0.98, 0.95, 0.9, 0.83, 0.74, 0.64, 0.54, 0.45, 0.36, 0.27, 0.19];

const toHsv = converter('hsv'), toOklch = converter('oklch');
const hex = (c) => formatHex(c);
const wrap = (h) => ((h % 360) + 360) % 360;
const oklch = (l, c, h) => clampChroma({ mode: 'oklch', l, c, h }, 'oklch');

function ramp(color) {
  const { c, h } = color;
  return Object.fromEntries(STEPS.map((s, i) => {
    const l = LIGHTNESS[i];
    const bell = 1 - 0.7 * Math.min(1, Math.abs(l - 0.62) / 0.4); // less chroma at the extremes
    return [s, hex(oklch(l, c * bell, h))];
  }));
}

function buildRoles(base, mode) {
  const hsv = toHsv(base), lch = toOklch(base);
  const h = lch.h ?? 0, c = lch.c ?? 0;
  let accent, light, dark, extras = [];
  if (mode === 'golden') {
    const s = hsv.s ?? 0, hh = hsv.h ?? 0;
    accent = { mode: 'hsv', h: wrap(hh - 137.5), s, v: 0.95 };
    light = { mode: 'hsv', h: hh, s: s * 0.382, v: 0.81 };
    dark = { mode: 'hsv', h: hh, s, v: hsv.v * 0.382 };
  } else {
    const rot = MODES[mode];
    const mk = (d) => oklch(lch.l, c, wrap(h + d));
    const hues = rot.map(mk);
    if (mode === 'mono') {
      const surf = ramp(toOklch(oklch(0.55, 0.012, h)))[50];
      const up = oklch(Math.min(0.97, lch.l + 0.25), c, h), down = oklch(Math.max(0.1, lch.l - 0.25), c, h);
      accent = wcagContrast(hex(up), surf) > wcagContrast(hex(down), surf) ? up : down;
    } else accent = hues[0];
    extras = hues.slice(1);
    light = oklch(0.95, c * 0.25, h);
    dark = oklch(0.24, c * 0.5, h);
  }
  const neutral = oklch(0.55, 0.012, h);
  return { primary: base, accent, light, dark, neutral, extras };
}

const contrastLabel = (r) => (r >= 4.5 ? 'AA' : r >= 3 ? 'AA-large' : 'FAIL');

cli(HELP, { strings: ['base', 'mode', 'out', 'name', 'scheme', 'roles', 'ink'], defaults: { mode: 'golden', out: 'brand', name: 'brand', scheme: 'brand-led' } }, ({ flags }) => {
  if (!flags.base) throw new UsageError('--base is required');
  const base = parse(flags.base);
  if (!base) throw new UsageError(`cannot parse color: ${flags.base}`);
  if (flags.mode !== 'golden' && !(flags.mode in MODES)) throw new UsageError(`unknown mode: ${flags.mode}`);
  if (!['brand-led', 'ink-accent'].includes(flags.scheme)) throw new UsageError(`unknown scheme: ${flags.scheme}`);
  const ink = flags.ink ? parse(flags.ink) : null;
  if (flags.ink && !ink) throw new UsageError(`cannot parse --ink: ${flags.ink}`);
  if (!/^[\w.-]+$/.test(flags.name)) throw new UsageError('--name must be a simple file-safe word');

  const r = buildRoles(base, flags.mode);
  if (ink) r.dark = ink;
  const roles = { primary: hex(r.primary), accent: hex(r.accent), light: hex(r.light), dark: hex(r.dark), neutral: hex(r.neutral) };
  const ramps = { primary: ramp(toOklch(r.primary)), neutral: ramp(toOklch(r.neutral)) };
  const extras = r.extras.map(hex);
  // 60% must be a calm near-white (or near-black for dark themes), never a mid-tone tint:
  // use the base-tinted neutral 50 as background; "light" stays a supporting tint.
  roles.surface = ramps.neutral[50];

  const ROLE_NAMES = Object.keys(roles);
  const USES = {
    surface: 'background (neutral 50, tinted toward base hue)', primary: 'brand areas, headings, key blocks',
    accent: 'CTAs, highlights', dark: 'ink: text, dark sections', light: 'supporting tint', neutral: 'secondary text, borders',
  };
  let shares = flags.scheme === 'ink-accent'
    ? [[60, 'surface'], [30, 'dark'], [10, 'primary']]
    : [[60, 'surface'], [30, 'primary'], [10, 'accent']];
  if (flags.roles) {
    shares = flags.roles.split(',').map((t) => {
      const [n, role] = t.split('=').map((x) => x.trim());
      if (!/^\d+(\.\d+)?$/.test(n ?? '') || !role) throw new UsageError(`bad --roles entry "${t}" (want share=role)`);
      if (!ROLE_NAMES.includes(role)) throw new UsageError(`unknown role "${role}" in --roles (valid: ${ROLE_NAMES.join(', ')})`);
      return [+n, role];
    });
    if (Math.abs(shares.reduce((a, [n]) => a + n, 0) - 100) > 0.01) throw new UsageError('--roles shares must sum to 100');
  }
  const allocation = shares.map(([share, role]) => ({
    share, role, hex: roles[role],
    use: role === 'primary' && share <= 10 ? 'signal color: CTAs, highlights' : USES[role],
  }));

  const pairs = [
    ['dark', 'surface'], ['primary', 'surface'], ['accent', 'surface'], ['neutral', 'surface'],
    ['dark', 'light'], ['primary', 'light'],
    ['light', 'primary'], ['dark', 'primary'], ['light', 'dark'], ['dark', 'accent'], ['light', 'accent'],
  ];
  const contrast = pairs.map(([fg, bg]) => {
    const ratio = wcagContrast(roles[fg], roles[bg]);
    return { fg, bg, ratio: +ratio.toFixed(2), rating: contrastLabel(ratio) };
  });

  const warnings = ROLE_NAMES.filter((k) => k !== 'surface')
    .map((k) => ({ role: k, ratio: +wcagContrast(roles[k], roles.surface).toFixed(2) }))
    .filter((w) => w.ratio < 3)
    .map((w) => `never use ${w.role} ${roles[w.role]} as text on light (${w.ratio}:1 on surface, needs >= 3)`);

  ensureDir(flags.out);
  const p = (ext) => join(flags.out, `${flags.name}.${ext}`);
  writeFileSync(p('palette.json'), JSON.stringify({ base: hex(base), mode: flags.mode, scheme: flags.scheme, roles, extras, ramps, allocation, contrast, warnings }, null, 2) + '\n');

  const v = (k, val) => `  --${flags.name}-${k}: ${val};`;
  const css = [`:root {`, ...Object.entries(roles).map(([k, x]) => v(k, x)),
    ...extras.map((x, i) => v(`extra-${i + 1}`, x)),
    ...Object.entries(ramps).flatMap(([n, rp]) => Object.entries(rp).map(([s, x]) => v(`${n}-${s}`, x))),
    `}`, ''].join('\n');
  writeFileSync(p('tokens.css'), css);

  writeFileSync(p('swatches.svg'), swatchSvg(roles, ramps, allocation, flags.name, flags.mode));
  renderPng(p('swatches.svg'), p('swatches.png'), 1200);

  console.log(`mode: ${flags.mode}   scheme: ${flags.scheme}   base: ${hex(base)}`);
  console.log('roles:  ' + Object.entries(roles).map(([k, x]) => `${k} ${x}`).join('  '));
  if (extras.length) console.log(`extras: ${extras.join(' ')}`);
  console.log('\n60-30-10:');
  for (const a of allocation) console.log(`  ${a.share}%  ${a.role.padEnd(8)} ${a.hex}  ${a.use}`);
  console.log('\nWCAG 2 contrast (text on background):');
  for (const c of contrast) console.log(`  ${c.fg.padEnd(8)} on ${c.bg.padEnd(8)} ${String(c.ratio).padStart(6)}  ${c.rating}`);
  for (const w of warnings) console.log(`  WARN ${w}`);
  console.log(`\nwrote ${['palette.json', 'tokens.css', 'swatches.svg', 'swatches.png'].map(p).join('\n      ')}`);
});

function swatchSvg(roles, ramps, allocation, name, mode) {
  const W = 1200, M = 40;
  const ink = (bg) => (wcagContrast('#000', bg) >= wcagContrast('#fff', bg) ? '#000' : '#fff');
  const label = (x, y, text, fill, size = 14, weight = 400) =>
    `<text x="${x}" y="${y}" font-family="sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${text}</text>`;
  let s = '', y = 70;
  const names = Object.keys(roles), sw = (W - 2 * M) / names.length;
  names.forEach((n, i) => {
    const x = M + i * sw;
    s += `<rect x="${x}" y="${y}" width="${sw - 8}" height="130" rx="8" fill="${roles[n]}" stroke="#0002"/>`
      + label(x + 12, y + 90, n, ink(roles[n]), 16, 700) + label(x + 12, y + 112, roles[n], ink(roles[n]), 14);
  });
  y += 170;
  for (const [n, rp] of Object.entries(ramps)) {
    s += label(M, y, `${n} ramp`, '#333', 14, 700);
    const cw = (W - 2 * M) / STEPS.length;
    STEPS.forEach((st, i) => {
      const c = rp[st], x = M + i * cw;
      s += `<rect x="${x}" y="${y + 10}" width="${cw}" height="80" fill="${c}"/>`
        + label(x + 6, y + 70, st, ink(c), 12, 700) + label(x + 6, y + 84, c, ink(c), 10);
    });
    y += 120;
  }
  s += label(M, y, '60-30-10', '#333', 14, 700);
  let x = M;
  for (const a of allocation) {
    const w = ((W - 2 * M) * a.share) / 100;
    s += `<rect x="${x}" y="${y + 10}" width="${w}" height="60" fill="${a.hex}" stroke="#0002"/>`
      + label(x + 10, y + 46, w > 200 ? `${a.share}% ${a.role} ${a.hex}` : `${a.share}% ${a.role}`, ink(a.hex), 13, 700);
    x += w;
  }
  y += 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}" viewBox="0 0 ${W} ${y}"><rect width="${W}" height="${y}" fill="#fff"/>${label(M, 44, `${name} palette (${mode})`, '#111', 22, 700)}${s}</svg>\n`;
}
