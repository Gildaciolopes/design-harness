#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ensureDir } from './lib/svg.mjs';

const HELP = `
page-record.mjs <url> [--script steps.json] [--out dir] [--name base] [--size 1470x956] [--dpr 2] [--fps 60] [--crf 20] [--cursor|--no-cursor] [--keep-frames]

Record a page interaction as mp4 (Playwright + installed Google Chrome, CDP screencast, ffmpeg).
  Default size/dpr: main display logical resolution via system_profiler (Retina -> dpr 2); fallback 1440x900 @1.
  --script: JSON array of steps (default tour: wait 3000, wheel-scroll to bottom, wait 1500, scroll back to top).
  Steps: {"wait":ms} {"move":"sel"|[x,y]} {"hover":"sel"} {"click":"sel"} {"scroll":px}
         {"scrollTo":"sel","offset":90} {"drag":"input[type=range] sel","to":0..1}
         {"type":"sel","text":"..."} {"goto":"url"}
  Visible cursor is injected by default (--no-cursor disables). Output dir default: ./_rec; file <name>.mp4.
  --keep-frames keeps the jpeg frames. Needs ffmpeg on PATH and Google Chrome. Writes only inside --out.
Exit: 0 ok, 1 usage error, 2 crash.
`;

function detectDisplay() {
  try {
    const r = spawnSync('system_profiler', ['-json', 'SPDisplaysDataType'], { encoding: 'utf8', timeout: 15000 });
    const j = JSON.parse(r.stdout);
    const disps = j.SPDisplaysDataType.flatMap((g) => g.spdisplays_ndrvs ?? []);
    const main = disps.find((d) => d.spdisplays_main === 'spdisplays_yes') ?? disps[0];
    const m = /(\d+)\s*x\s*(\d+)/.exec(main?._spdisplays_resolution ?? '');
    if (m) return { w: +m[1], h: +m[2], dpr: /retina/i.test(`${main._spdisplays_resolution} ${main.spdisplays_pixelresolution ?? ''} ${main._name ?? ''}`) ? 2 : 1 };
  } catch {}
  return { w: 1440, h: 900, dpr: 1 };
}

const CURSOR = `(() => {
  const mk = () => {
    if (document.getElementById('__rec_cursor')) return;
    const c = document.createElement('div'); c.id = '__rec_cursor';
    c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid #111;box-shadow:0 0 0 1px rgba(255,255,255,.8),0 2px 8px rgba(0,0,0,.35);z-index:2147483647;pointer-events:none;transition:transform .12s ease;transform:translate(-100px,-100px)';
    document.documentElement.appendChild(c);
    let x = -100, y = -100, s = 1;
    const up = () => { c.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; };
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; up(); }, true);
    addEventListener('pointerdown', () => { s = 0.65; up(); }, true);
    addEventListener('pointerup', () => { s = 1; up(); }, true);
  };
  if (document.documentElement) mk(); else addEventListener('DOMContentLoaded', mk);
})();`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wheel(page, total, step = 40, gap = 16) {
  const dir = Math.sign(total);
  let left = Math.abs(total);
  while (left > 0) { const d = Math.min(step, left); await page.mouse.wheel(0, dir * d); left -= d; await sleep(gap); }
}

const moveTo = (page, x, y) => page.mouse.move(x, y, { steps: 30 });

async function box(page, sel) {
  const loc = page.locator(sel).first();
  try { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }); } catch { throw new Error(`selector not found or not visible within 5 s: ${sel}`); }
  const b = await loc.boundingBox();
  if (!b) throw new Error(`no box for ${sel}`);
  return b;
}

async function runStep(page, st) {
  if ('wait' in st) return sleep(Number(st.wait));
  if ('goto' in st) { await page.goto(st.goto, { waitUntil: 'load' }); return; }
  if ('move' in st) {
    if (Array.isArray(st.move)) return moveTo(page, st.move[0], st.move[1]);
    const b = await box(page, st.move);
    return moveTo(page, b.x + b.width / 2, b.y + b.height / 2);
  }
  if ('hover' in st) {
    const b = await box(page, st.hover);
    await moveTo(page, b.x + b.width * 0.3, b.y + b.height * 0.5);
    await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.55, { steps: 25 });
    return;
  }
  if ('click' in st) {
    const b = await box(page, st.click);
    await moveTo(page, b.x + b.width / 2, b.y + b.height / 2);
    await sleep(150); await page.mouse.down(); await sleep(120); await page.mouse.up(); return;
  }
  if ('scroll' in st) return wheel(page, Number(st.scroll));
  if ('scrollTo' in st) {
    const off = st.offset ?? 90;
    for (let i = 0; i < 400; i++) {
      const top = await page.evaluate((s) => document.querySelector(s)?.getBoundingClientRect().top ?? null, st.scrollTo);
      if (top === null) throw new Error(`no element ${st.scrollTo}`);
      const d = top - off;
      if (Math.abs(d) < 8) return;
      await wheel(page, Math.sign(d) * Math.min(Math.abs(d), 200));
      await sleep(30);
    }
    return;
  }
  if ('drag' in st) {
    const b = await box(page, st.drag);
    const frac = Math.min(1, Math.max(0, Number(st.to)));
    const val = await page.locator(st.drag).first().evaluate((el) => (el.value - (el.min || 0)) / ((el.max || 100) - (el.min || 0)));
    const y = b.y + b.height / 2;
    await moveTo(page, b.x + b.width * (Number.isFinite(val) ? val : 0.5), y);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * frac, y, { steps: 60 });
    await sleep(100); await page.mouse.up(); return;
  }
  if ('type' in st) {
    await page.locator(st.type).first().click();
    await page.locator(st.type).first().pressSequentially(String(st.text ?? ''), { delay: 70 }); return;
  }
  throw new UsageError(`unknown step: ${JSON.stringify(st)}`);
}

// Validate every step before Chrome starts, so a typo never costs a recording.
const STEP_KEYS = { wait: 'num', goto: 'str', move: 'any', hover: 'str', click: 'str', scroll: 'num', scrollTo: 'str', drag: 'str', type: 'str' };
function checkStep(st, i) {
  const at = `step ${i}: ${JSON.stringify(st)}`;
  if (!st || typeof st !== 'object' || Array.isArray(st)) throw new UsageError(`${at} must be an object`);
  const k = Object.keys(STEP_KEYS).find((key) => key in st);
  if (!k) throw new UsageError(`${at} has no known action (${Object.keys(STEP_KEYS).join(', ')})`);
  const v = st[k];
  if (STEP_KEYS[k] === 'num' && !Number.isFinite(Number(v))) throw new UsageError(`${at}: ${k} must be a number`);
  if (STEP_KEYS[k] === 'str' && (typeof v !== 'string' || !v)) throw new UsageError(`${at}: ${k} must be a non-empty string`);
  if (k === 'move' && !(typeof v === 'string' || (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)))) throw new UsageError(`${at}: move must be a selector or [x, y]`);
  if (k === 'drag' && !Number.isFinite(Number(st.to))) throw new UsageError(`${at}: drag needs a numeric "to" (0-1)`);
  if (k === 'scrollTo' && st.offset != null && !Number.isFinite(Number(st.offset))) throw new UsageError(`${at}: offset must be a number`);
}

cli(HELP, { strings: ['script', 'out', 'name', 'size', 'dpr', 'fps', 'crf'], bools: ['cursor', 'no-cursor', 'keep-frames'], defaults: { out: '_rec' }, positionals: 1 }, async ({ flags, pos }) => {
  const url = pos[0];
  if (!/^(https?|file):\/\//i.test(url)) throw new UsageError('url must start with http(s):// or file://');
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) throw new UsageError('ffmpeg not found on PATH');
  let steps = null;
  if (flags.script) {
    if (!existsSync(flags.script)) throw new UsageError(`script not found: ${flags.script}`);
    try { steps = JSON.parse(readFileSync(flags.script, 'utf8')); } catch (e) { throw new UsageError(`bad script JSON: ${e.message}`); }
    if (!Array.isArray(steps)) throw new UsageError('script must be a JSON array');
    steps.forEach(checkStep);
  }
  const disp = detectDisplay();
  let w = disp.w, h = disp.h;
  if (flags.size) {
    const m = /^(\d+)x(\d+)$/.exec(flags.size);
    if (!m) throw new UsageError('--size must be WxH, e.g. 1470x956');
    w = +m[1]; h = +m[2];
  }
  const dpr = flags.dpr != null ? Number(flags.dpr) : disp.dpr;
  const fps = Number(flags.fps ?? 60), crf = Number(flags.crf ?? 20);
  if (!(dpr > 0 && dpr <= 4) || !(fps > 0 && fps <= 120) || !(crf >= 0 && crf <= 51)) throw new UsageError('bad --dpr/--fps/--crf');
  const cursor = !flags['no-cursor'];
  const name = flags.name ?? 'recording';
  const out = resolve(flags.out);
  ensureDir(out);
  const framesDir = join(out, `${name}-frames`);
  rmSync(framesDir, { recursive: true, force: true });
  ensureDir(framesDir);
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  const evenW = Math.round(pw / 2) * 2, evenH = Math.round(ph / 2) * 2;

  // Frames are removed on failure too (unless --keep-frames), so a broken run leaves nothing behind.
  try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: 'chrome' });
  const frames = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    if (cursor) await ctx.addInitScript(CURSOR);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    const writes = [];
    cdp.on('Page.screencastFrame', (f) => {
      const file = join(framesDir, `f${String(frames.length).padStart(6, '0')}.jpg`);
      frames.push({ file, t: f.metadata.timestamp });
      writes.push(Promise.resolve().then(() => writeFileSync(file, Buffer.from(f.data, 'base64'))));
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await page.goto(url, { waitUntil: 'load' });
    await page.mouse.move(w / 2, h / 2);
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: pw, maxHeight: ph });
    if (steps) for (const st of steps) await runStep(page, st);
    else {
      await sleep(3000);
      const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      await wheel(page, H, 60, 16);
      await sleep(1500);
      await wheel(page, -H, 60, 16);
    }
    await sleep(300);
    await cdp.send('Page.stopScreencast');
    await Promise.all(writes);
  } finally { await browser.close(); }

  if (frames.length < 2) throw new Error('no screencast frames captured');
  const q = (p) => p.replace(/'/g, "'\\''");
  const list = join(framesDir, 'list.txt');
  let txt = '';
  frames.forEach((f, i) => {
    const dur = i < frames.length - 1 ? Math.max(0.001, frames[i + 1].t - f.t) : 0.5;
    txt += `file '${q(f.file)}'\nduration ${dur.toFixed(5)}\n`;
  });
  txt += `file '${q(frames.at(-1).file)}'\n`; // concat demuxer drops the last duration unless the file repeats
  writeFileSync(list, txt);
  const mp4 = join(out, `${name}.mp4`);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
    '-vf', `fps=${fps},scale=${evenW}:${evenH}:flags=lanczos,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-movflags', '+faststart', mp4], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
  const secs = frames.at(-1).t - frames[0].t + 0.5;
  console.log(`frames: ${frames.length}`);
  console.log(`duration: ${secs.toFixed(1)}s`);
  console.log(`fps observed: ${(frames.length / secs).toFixed(1)} (encoded at ${fps})`);
  console.log(`size: ${evenW}x${evenH} (viewport ${w}x${h} @${dpr})`);
  console.log(`output: ${mp4}`);
  } finally {
    if (!flags['keep-frames']) rmSync(framesDir, { recursive: true, force: true });
  }
});
