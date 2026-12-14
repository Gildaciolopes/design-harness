#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { existsSync, readdirSync, rmSync, readFileSync } from 'node:fs';
import { resolve, basename, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ensureDir, run } from './lib/svg.mjs';

const HELP = `
page-shot.mjs <url|file.html> [--out dir] [--name base] [--mobile] [--slice 2200] [--scale 0.5] [--browser chrome|chromium]
  [--lighthouse] [--lh-only] [--lh-min n]

Full-page screenshots via Playwright (chromium), cut into readable parts with magick.
  desktop 1440x900 always; --mobile also 390x844. Waits 2500 ms before each shot.
  Tall images are cropped into --slice px tall parts (source pixels), then resized by --scale.
Local files are converted to file:// URLs. Output dir default: ./_shots
Files: <name>-desktop.png, <name>-desktop-part01.png ..., <name>-mobile-partNN.png
Needs: npx playwright + Google Chrome (default when installed) or its chromium (npx playwright install chromium), magick.
--lighthouse   also runs Lighthouse (pinned 12.8.2 via npx) on http(s) URLs, mobile + desktop preset; prints a compact summary
               (scores, FCP/LCP/TBT/CLS/SI, LCP element + phases, up to 6 failing audits). Raw JSON: <name>-lh-<mobile|desktop>.json
               Local files get a WARN and are skipped.
--lh-only      implies --lighthouse and skips the screenshots; exit 1 if no Lighthouse run succeeds.
--lh-min n     implies --lighthouse; exit 1 if the mobile performance score (x100) is below n or could not be measured.
               Without --lh-min/--lh-only, Lighthouse failures are only warnings.
Exit: 0 ok, 1 usage error or failed Lighthouse gate, 2 crash.
`;

cli(HELP, { strings: ['out', 'name', 'slice', 'scale', 'browser', 'lh-min'], bools: ['mobile', 'lighthouse', 'lh-only'], defaults: { out: '_shots', slice: '2200', scale: '0.5' }, positionals: 1 }, ({ flags, pos }) => {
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
  const lhOnly = !!flags['lh-only'];
  const doLh = !!flags.lighthouse || lhOnly || flags['lh-min'] != null;
  const lhMin = flags['lh-min'] != null ? Number(flags['lh-min']) : null;
  if (lhMin != null && (flags['lh-min'] === '' || !(lhMin >= 0 && lhMin <= 100))) throw new UsageError('--lh-min must be 0..100');

  let code = 0;
  if (doLh) code = lighthouse(url, out, base, lhMin, lhOnly);
  if (lhOnly) return code;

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
  return code;
});

// Returns the exit code: 1 when a gate (--lh-min or --lh-only) asked for a result Lighthouse could not give.
function lighthouse(url, out, base, lhMin, lhOnly) {
  const strict = lhMin != null || lhOnly;
  if (!/^https?:\/\//i.test(url)) {
    console.log(`${strict ? 'FAIL' : 'WARN'} Lighthouse needs an http(s) URL; skipped for a local file`);
    return strict ? 1 : 0;
  }
  let mobilePerf = null, ran = 0;
  for (const ff of ['mobile', 'desktop']) {
    const file = join(out, `${base}-lh-${ff}.json`);
    const args = ['--yes', 'lighthouse@12.8.2', url, '--quiet', '--chrome-flags=--headless=new', '--output=json', `--output-path=${file}`];
    if (ff === 'desktop') args.push('--preset=desktop');
    try { run('npx', args, { timeout: 300000 }); } catch (e) { console.log(`WARN lighthouse ${ff} failed: ${e.message}`); continue; }
    let j;
    try { j = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.log(`WARN cannot read ${file}: ${e.message}`); continue; }
    ran++;
    const A = j.audits ?? {};
    const sc = Object.entries(j.categories ?? {}).map(([k, c]) => `${k} ${c.score == null ? 'n/a' : Math.round(c.score * 100)}`);
    if (ff === 'mobile') { const c = j.categories?.performance?.score; mobilePerf = c == null ? null : Math.round(c * 100); }
    const dv = (id) => A[id]?.displayValue ?? 'n/a';
    console.log(`lighthouse ${ff}: ${file}`);
    console.log(`  scores: ${sc.join(' | ')}`);
    console.log(`  FCP ${dv('first-contentful-paint')} | LCP ${dv('largest-contentful-paint')} | TBT ${dv('total-blocking-time')} | CLS ${dv('cumulative-layout-shift')} | SI ${dv('speed-index')}`);
    const lcp = A['largest-contentful-paint-element']?.details?.items;
    const sel = lcp?.[0]?.items?.[0]?.node?.selector;
    if (sel) console.log(`  LCP element: ${sel}`);
    const ph = lcp?.[1]?.items;
    if (Array.isArray(ph) && ph.length) console.log(`  LCP phases: ${ph.map((p) => `${p.phase} ${Math.round(p.timing ?? 0)}ms`).join(', ')}`);
    const fails = Object.values(A)
      .filter((a) => a.score != null && a.score < 0.9 && ['binary', 'numeric', 'metricSavings'].includes(a.scoreDisplayMode))
      .sort((a, b) => a.score - b.score).slice(0, 6);
    if (fails.length) {
      console.log('  failing:');
      for (const a of fails) console.log(`    - ${a.id} (${Math.round(a.score * 100)})${a.displayValue ? ': ' + a.displayValue : ''}`);
    }
  }
  if (lhOnly && ran === 0) { console.log('FAIL no Lighthouse run succeeded'); return 1; }
  if (lhMin != null && mobilePerf == null) { console.log('FAIL mobile performance unavailable, cannot check --lh-min'); return 1; }
  if (lhMin != null && mobilePerf < lhMin) {
    console.log(`FAIL mobile performance ${mobilePerf} < ${lhMin}`);
    return 1;
  }
  return 0;
}
