#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { resolve, basename, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ensureDir, run } from './lib/svg.mjs';

const HELP = `
page-shot.mjs <url|file.html> [--out dir] [--name base] [--mobile] [--slice 2200] [--scale 0.5] [--browser chrome|chromium]

Full-page screenshots via Playwright (chromium), cut into readable parts with magick.
  desktop 1440x900 always; --mobile also 390x844. Waits 2500 ms before each shot.
  Tall images are cropped into --slice px tall parts (source pixels), then resized by --scale.
Local files are converted to file:// URLs. Output dir default: ./_shots
Files: <name>-desktop.png, <name>-desktop-part01.png ..., <name>-mobile-partNN.png
Needs: npx playwright + Google Chrome (default when installed) or its chromium (npx playwright install chromium), magick.
Exit: 0 ok, 1 usage error, 2 crash.
`;

cli(HELP, { strings: ['out', 'name', 'slice', 'scale', 'browser'], bools: ['mobile'], defaults: { out: '_shots', slice: '2200', scale: '0.5' }, positionals: 1 }, ({ flags, pos }) => {
  const target = pos[0];
  const slice = Math.round(Number(flags.slice)), scale = Number(flags.scale);
  if (!(slice >= 100) || !(scale > 0 && scale <= 4)) throw new UsageError('--slice must be >= 100 and --scale in (0, 4]');
  let url = target, base;
  if (/^https?:\/\//i.test(target) || /^file:\/\//i.test(target)) {
    base = new URL(target).hostname.replace(/[^\w.-]+/g, '-') || 'page';
  } else {
    if (!existsSync(target)) throw new UsageError(`file not found: ${target}`);
    url = pathToFileURL(resolve(target)).href;
    base = basename(target, extname(target));
  }
  base = flags.name ?? base;
  const out = flags.out;
  ensureDir(out);

  // Prefer the installed Google Chrome (no browser download); fall back to playwright's chromium.
  const browser = flags.browser ?? (existsSync('/Applications/Google Chrome.app') ? 'chrome' : 'chromium');
  const chan = browser === 'chrome' ? ['--channel=chrome'] : [];
  const targets = [{ label: 'desktop', vp: '1440,900', w: 1440 }];
  if (flags.mobile) targets.push({ label: 'mobile', vp: '390,844', w: 390 });
  const parts = [];
  for (const t of targets) {
    const full = join(out, `${base}-${t.label}.png`);
    run('npx', ['--yes', 'playwright', 'screenshot', ...chan, '--full-page', `--viewport-size=${t.vp}`, '--wait-for-timeout=2500', url, full], { timeout: 120000 });
    for (const f of readdirSync(out)) if (f.startsWith(`${base}-${t.label}-part`) && f.endsWith('.png')) rmSync(join(out, f)); // stale parts from earlier runs
    const pattern = join(out, `${base}-${t.label}-part%02d.png`);
    // number from 01: crop yields 00.., renamed below via -scene 1
    run('magick', [full, '-crop', `${t.w}x${slice}`, '+repage', '-resize', `${Math.round(scale * 100)}%`, '-scene', '1', pattern]);
    console.log(`${t.label}: ${full}`);
    for (let i = 1; ; i++) {
      const f = join(out, `${base}-${t.label}-part${String(i).padStart(2, '0')}.png`);
      if (!existsSync(f)) break;
      parts.push(f);
    }
  }
  console.log(`parts (${parts.length}):`);
  for (const p of parts) console.log(p);
});
