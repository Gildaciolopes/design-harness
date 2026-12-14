#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELP = `
motion-diag.mjs <url|file.html> [--sel "h1,h2,.reveal"] [--size 1440x900] [--step 80] [--gap 50] [--json] [--mobile]

Catches scroll reveals whose hidden state is applied too late ("text visible, then animates in") and blink/pop reveals.
  Loads the page (waits 2500 ms), skips elements already in the viewport, then scrolls down with real mouse wheel
  events (step px every gap ms) and samples each matched element's effective opacity (ancestor product, split-text
  line children included) and position when it enters the viewport and for ~3 s after.
  FAIL visible-then-animate : entry opacity >= 0.6, then drops below 0.5 or jumps > 8 px
  WARN pop                  : entry opacity < 0.2 and full (>= 0.99) in < 250 ms
  FAIL never-visible        : still < 0.5 opacity 3 s after entering
  Second pass with prefers-reduced-motion: reduce -> FAIL "hidden under reduced motion" for any element < 0.99.
  --mobile also runs 390x844. Uses installed Google Chrome (channel chrome); never downloads a browser.
Exit: 0 ok (WARN allowed), 1 FAIL findings or usage error, 2 crash.
`;

// Runs in the page. Returns one record per matched element (document order).
function sampleInPage(sel) {
  const eff = (el) => {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      o *= parseFloat(cs.opacity);
    }
    return o;
  };
  const hasOwnText = (n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
  const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const els = [...document.querySelectorAll(sel)].map((el) => {
    const r = el.getBoundingClientRect();
    const lines = [...el.querySelectorAll('*')].filter(hasOwnText);
    let op = eff(el);
    let lr = null;
    if (lines.length) {
      op = Math.max(...lines.map(eff));
      // line position only for text blocks (split headings); container widgets reshuffle their children on purpose
      if (/^(h[1-6]|p|blockquote|li)$/i.test(el.tagName)) lr = lines[0].getBoundingClientRect();
    }
    const label = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      op, top: r.top, bottom: r.bottom, w: r.width, h: r.height,
      y: r.top + scrollY, x: r.left + scrollX,
      ly: lr ? lr.top + scrollY : null, lx: lr ? lr.left + scrollX : null,
      tag: el.tagName.toLowerCase() + (el.classList[0] ? '.' + el.classList[0] : ''),
      label, vh: innerHeight, sy: scrollY,
      pinned: (() => { for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') return true; } return false; })(),
    };
  });
  return { els, atBottom };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FOLLOW = 3200;

async function load(browser, url, w, h, reduced) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  return { ctx, page };
}

async function scrollRun(page, sel, w, h, step, gap) {
  await page.mouse.move(w / 2, h / 2);
  const initial = (await page.evaluate(sampleInPage, sel)).els;
  const tracks = initial.map((s, i) => ({
    i, tag: s.tag, label: s.label, skipped: s.top < s.vh && s.bottom > 0, entered: false, samples: [],
  }));
  const t0 = Date.now();
  let bottomAt = null;
  for (;;) {
    await page.mouse.wheel(0, step);
    await sleep(gap);
    const now = Date.now() - t0;
    const { els: cur, atBottom } = await page.evaluate(sampleInPage, sel);
    let pending = false;
    cur.forEach((s, i) => {
      const t = tracks[i];
      if (!t || t.skipped) return;
      if (!t.entered && s.w + s.h > 0 && s.top < s.vh && s.bottom > 0) { t.entered = true; t.t0 = now; }
      if (t.entered && now - t.t0 <= FOLLOW) {
        t.samples.push({ t: now - t.t0, op: s.op, y: s.y, x: s.x, ly: s.ly, lx: s.lx, sy: s.sy, pinned: s.pinned });
        pending = true;
      }
    });
    if (atBottom && bottomAt == null) bottomAt = now;
    if (bottomAt != null && (!pending || now - bottomAt > FOLLOW + 500)) break;
    if (now > 120000) break;
  }
  return tracks;
}

function judge(t) {
  const s = t.samples;
  if (!s.length) return null;
  const entry = s[0].op;
  let full = null, drop = false, jump = 0, seenVisible = entry >= 0.6;
  for (let k = 0; k < s.length; k++) {
    if (full == null && s[k].op >= 0.99) full = s[k].t;
    if (k > 0) {
      if (seenVisible && s[k].op < 0.5) drop = true;
      if (s[k].op >= 0.6) seenVisible = true;
      // displacement vs entry; min(doc, viewport) so pinned/sticky elements (fixed in the viewport) and normal
      // flow (fixed in the document) are not counted, only real transforms/layout moves.
      const disp = (a, b, key) => Math.min(Math.abs(a[key] - b[key]), Math.abs((a[key] - a.sy) - (b[key] - b.sy)));
      jump = Math.max(jump, disp(s[k], s[0], 'y'), Math.abs(s[k].x - s[0].x));
      if (s[k].ly != null && s[0].ly != null) jump = Math.max(jump, disp(s[k], s[0], 'ly'), Math.abs(s[k].lx - s[0].lx));
    }
  }
  if (s.some((x) => x.pinned)) jump = 0; // pinned/sticky scenes move with the scroll by design
  const maxOp = Math.max(...s.map((x) => x.op));
  const covered = s[s.length - 1].t >= FOLLOW - 400;
  let verdict = 'ok', level = 'ok', why = '';
  if (entry >= 0.6 && (drop || jump > 8)) { verdict = 'FAIL visible-then-animate'; level = 'fail'; why = drop ? 'opacity dropped after entry' : `moved ${Math.round(jump)}px after entry`; }
  else if (covered && maxOp < 0.5) { verdict = 'FAIL never-visible'; level = 'fail'; why = `opacity ${maxOp.toFixed(2)} after 3s`; }
  else if (entry < 0.2 && full != null && full < 250) { verdict = 'WARN pop'; level = 'warn'; why = `0->1 in ${full}ms`; }
  return { tag: t.tag, label: t.label, entry: +entry.toFixed(2), full, jump: Math.round(jump), verdict, level, why };
}

const pad = (v, n) => String(v).padEnd(n);
function table(rows) {
  console.log(`${pad('element', 44)}${pad('entry', 7)}${pad('ms->full', 10)}verdict`);
  for (const r of rows) {
    const name = `${r.tag} ${r.label}`.slice(0, 40).trim();
    console.log(`${pad(name, 44)}${pad(r.entry, 7)}${pad(r.full ?? '-', 10)}${r.verdict}${r.why ? ' (' + r.why + ')' : ''}`);
  }
}

cli(HELP, { strings: ['sel', 'size', 'step', 'gap'], bools: ['json', 'mobile'], defaults: { sel: 'h1,h2,.reveal', size: '1440x900', step: '80', gap: '50' }, positionals: 1 }, async ({ flags, pos }) => {
  const target = pos[0];
  const m = /^(\d+)x(\d+)$/.exec(flags.size);
  const step = Number(flags.step), gap = Number(flags.gap);
  if (!m) throw new UsageError('--size must be WxH, e.g. 1440x900');
  if (!(step > 0) || !(gap >= 0)) throw new UsageError('--step must be > 0 and --gap >= 0');
  let url = target;
  if (!/^(https?|file):\/\//i.test(target)) {
    if (!existsSync(target)) throw new UsageError(`file not found: ${target}`);
    url = pathToFileURL(resolve(target)).href;
  }
  const sizes = [[Number(m[1]), Number(m[2])]];
  if (flags.mobile) sizes.push([390, 844]);

  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: 'chrome' });
  const report = [];
  let fails = 0;
  try {
    for (const [w, h] of sizes) {
      const run = { size: `${w}x${h}`, motion: [], reduced: [] };
      let { ctx, page } = await load(browser, url, w, h, false);
      const tracks = await scrollRun(page, flags.sel, w, h, step, gap);
      await ctx.close();
      for (const t of tracks) { const j = judge(t); if (j) run.motion.push(j); }
      run.skipped = tracks.filter((t) => t.skipped).length;
      run.matched = tracks.length;

      ({ ctx, page } = await load(browser, url, w, h, true));
      await page.mouse.move(w / 2, h / 2);
      for (let k = 0; k < 2000; k++) { // scroll to the bottom, then re-sample everything
        await page.mouse.wheel(0, step * 4);
        await sleep(gap);
        if ((await page.evaluate(sampleInPage, flags.sel)).atBottom) break;
      }
      await sleep(1200);
      const fin = (await page.evaluate(sampleInPage, flags.sel)).els;
      await ctx.close();
      for (const s of fin) if (s.w + s.h > 0 && s.op < 0.99)
        run.reduced.push({ tag: s.tag, label: s.label, entry: +s.op.toFixed(2), full: null, verdict: 'FAIL hidden under reduced motion', level: 'fail', why: '' });

      fails += [...run.motion, ...run.reduced].filter((r) => r.level === 'fail').length;
      report.push(run);
    }
  } finally { await browser.close(); }

  if (flags.json) console.log(JSON.stringify({ url, fails, runs: report }, null, 2));
  else {
    for (const run of report) {
      console.log(`\n== ${run.size}: ${run.matched} matched, ${run.skipped} in first viewport (skipped), ${run.motion.length} tracked`);
      table(run.motion);
      if (run.reduced.length) { console.log('-- prefers-reduced-motion: reduce'); table(run.reduced); }
    }
    console.log(fails ? `\nFAIL: ${fails} finding(s)` : '\nPASS');
  }
  return fails ? 1 : 0;
});
