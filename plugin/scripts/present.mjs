#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, resolve, extname, join, basename } from 'node:path';
import { readSvg, parseViewBox, mono, prefixIds } from './lib/svg.mjs';
import { avatar, appIcon, bodyOf } from './lib/compose.mjs';

const HELP = `
present.mjs <config.json> [--out page.html]
present.mjs --stacks <shotsDir> [config.json] [--comps <dir>] [--screens list,edit] [--width 360] [--out page.html]

Builds a self-contained comparison page so a non-designer can pick an option by looking.
Config JSON:
  { "title": "...", "lead": "...", "ask": "...", "brandName": "Acme" (optional, chat row name),
    "lang": "en" | "pt" (default en),
    "fontFaces": [{ "family": "Space Grotesk", "src": "fonts/sg-700.ttf", "weight": 700 }],
    "brandColor": "#ffc72c", "ink": "#111111", "canvas": "#ffffff",
    "options": [{ "id": "a", "name": "...", "desc": "...", "symbol": "a-symbol.svg",
                  "lockup": "a-lockup.svg", "recommended": true }],
    "contexts": ["big", "whatsapp", "sizes", "header", "dark", "brand"] }  (add "appicon" for apps)
Contexts: big (symbol and lockup), whatsapp (chat-list row, round avatar), sizes (avatar 96/40, symbol 32/16),
          header (site header mock), dark (lockup on ink), brand (lockup on brand color),
          appicon (home-screen icons: iOS light / dark / tinted rounded squares and Android adaptive circle,
          at 60 and 29 px, on a wallpaper; opt-in, use it whenever the brand ships an app),
          screens (UI directions: each option's "screens": [{ "src": "a-light.png", "caption": "Claro" }, ...]
          shown side by side at phone height; PNG/JPG/WebP embedded. Use contexts ["screens"] alone for app
          or page directions).
--stacks: cross-stack comparison grid from real screenshots. <shotsDir>/<stack>/<screen>-<variant>.png
  (stacks: swiftui, uikit, compose, flutter, expo, rn; others are added after these). Rows = screen-variant,
  columns = stack; files prefixed android- are the Android run of a cross-platform stack and get their own column
  ("Flutter · Android"). Missing cells show an explicit "missing" placeholder. --comps <dir> adds a first column
  with the approved comp, read from <dir>/<screen>-<variant>.png (a dir with only HTML comps is skipped with a
  warning). --screens keeps only those screens (the part before the first "-"). Optional config.json gives
  title, lead, ask, lang, brandColor, ink, canvas, fontFaces (all optional; defaults apply).
  Images are downscaled to --width px (default 360) with ImageMagick when available, else embedded as is.
An option needs a symbol and/or a lockup; contexts that need a missing one are skipped for that option.
Font files are embedded as base64, SVGs inline, so the page is a single file. Paths are relative to the cwd
(or to the config file). Default --out: ./present.html
Exit: 0 ok, 1 usage error, 2 crash.
`;

const T = {
  pt: { big: 'Em grande', whatsapp: 'No WhatsApp', sizes: 'Em tamanhos pequenos', header: 'No cabeçalho do site', dark: 'Sobre fundo escuro', brand: 'Sobre a cor da marca', screens: 'As telas', screensNote: 'Mesmo conteúdo real nas três; tamanho de celular (390 × 844).', appicon: 'Como ícone de app',
    appiconNote: 'Tela inicial: iOS claro, escuro e tingido, Android (círculo adaptativo); 60 e 29 px.', iosLight: 'iOS', iosDark: 'iOS escuro', iosTinted: 'iOS tingido', android: 'Android', small: '29 px',
    recommended: 'Recomendada', option: 'Opção', msg: 'Oi! Seu pedido foi confirmado.', time: '09:41', now: 'agora', ask: 'Qual você escolhe?',
    nav: ['Início', 'Como funciona', 'Preços'], cta: 'Começar', symbol: 'Símbolo', lockup: 'Assinatura', none: 'sem arte para este contexto',
    bigNote: 'Símbolo e assinatura no tamanho de leitura.', waNote: 'O círculo é o que a pessoa vê na lista de conversas.',
    sizesNote: 'Avatar 96 e 40 px, símbolo 32 e 16 px.', headerNote: 'Assinatura com 26 px de altura, como no site.', darkNote: 'Versão invertida.', brandNote: 'Assinatura sobre a cor da marca.' },
  en: { big: 'Large', whatsapp: 'In WhatsApp', sizes: 'At small sizes', header: 'In the site header', dark: 'On a dark background', brand: 'On the brand color', screens: 'The screens', screensNote: 'Same real content in all; phone size (390 × 844).', appicon: 'As an app icon',
    appiconNote: 'Home screen: iOS light, dark and tinted, Android (adaptive circle); 60 and 29 px.', iosLight: 'iOS', iosDark: 'iOS dark', iosTinted: 'iOS tinted', android: 'Android', small: '29 px',
    recommended: 'Recommended', option: 'Option', msg: 'Hi! Your order is confirmed.', time: '9:41 AM', now: 'now', ask: 'Which one do you pick?',
    nav: ['Home', 'How it works', 'Pricing'], cta: 'Get started', symbol: 'Symbol', lockup: 'Lockup', none: 'no artwork for this context',
    bigNote: 'Symbol and lockup at reading size.', waNote: 'The circle is what people see in the chat list.',
    sizesNote: 'Avatar 96 and 40 px, symbol 32 and 16 px.', headerNote: 'Lockup at 26 px tall, as on the site.', darkNote: 'Inverted version.', brandNote: 'Lockup on the brand color.' },
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function lum(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
// readable foreground on a background
const onColor = (bg, ink, canvas) => (lum(bg) > 0.4 ? ink : canvas);

let uid = 0;
// Inline svg markup. color given -> mono recolor (fill-rule untouched); otherwise original colors, currentColor = ink.
function inline(svg, { color = null, cls = '', style = '' } = {}) {
  const vb = parseViewBox(svg);
  if (!vb) throw new UsageError('every SVG used in present.mjs needs a viewBox');
  const body = prefixIds(bodyOf(svg, null), `p${uid++}-`);
  const inner = color ? `<g fill="${color}">${mono(body, color)}</g>` : body;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" class="${cls}" style="${style}" role="img" aria-hidden="true">${inner}</svg>`;
}

const STACK_ORDER = ['swiftui', 'uikit', 'compose', 'flutter', 'expo', 'rn'];
const STACK_NAME = { swiftui: 'SwiftUI', uikit: 'UIKit', compose: 'Jetpack Compose', flutter: 'Flutter', expo: 'Expo', rn: 'React Native' };
const VARIANT_ORDER = ['light', 'dark', 'xxl'];
const LABEL = {
  pt: { list: 'Lista', lists: 'Listas', edit: 'Editar', adding: 'Adicionando', finish: 'Compra concluída', light: 'claro', dark: 'escuro', xxl: 'texto máximo', 'cart-open': 'carrinho aberto' },
  en: { list: 'List', lists: 'Lists', edit: 'Edit', adding: 'Adding', finish: 'Purchase done', light: 'light', dark: 'dark', xxl: 'max text', 'cart-open': 'cart open' },
};
const ST = {
  pt: { title: 'Comparação entre versões', lead: 'Capturas dos apps de verdade, lado a lado, tela por tela.', ask: 'O que você mudaria?', grid: 'Tela por tela', note: 'Cada linha é uma tela; cada coluna, uma versão do app.', comp: 'Aprovado', missing: 'faltando', screen: 'Tela' },
  en: { title: 'Cross-stack comparison', lead: 'Real app screenshots, side by side, screen by screen.', ask: 'What would you change?', grid: 'Screen by screen', note: 'Each row is a screen; each column, a build of the app.', comp: 'Approved', missing: 'missing', screen: 'Screen' },
};
const IMG = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const imgFiles = (d) => readdirSync(d).filter((f) => IMG[extname(f).toLowerCase()]);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Downscale with ImageMagick when present (phone shots are ~1200 px wide; the page shows them ~200 px).
function shrinker(width) {
  let ok = false;
  try { execFileSync('magick', ['-version'], { stdio: 'ignore' }); ok = true; } catch { /* no magick: embed as is */ }
  const tmp = ok ? mkdtempSync(join(tmpdir(), 'present-')) : null;
  let n = 0;
  const read = (p) => {
    const mime = IMG[extname(p).toLowerCase()];
    if (!ok) return { mime, buf: readFileSync(p) };
    const out = join(tmp, `${n++}.png`);
    try { execFileSync('magick', [p, '-resize', `${width}x>`, '-strip', '-colors', '256', out], { stdio: 'ignore' }); return { mime: 'image/png', buf: readFileSync(out) }; } catch { return { mime, buf: readFileSync(p) }; }
  };
  return { read, ok, done: () => tmp && rmSync(tmp, { recursive: true, force: true }) };
}

function stacksMode(flags, cfg, cfgDir) {
  const lang = cfg.lang ?? 'en';
  const L = ST[lang], LB = LABEL[lang];
  if (!L) throw new UsageError('lang must be en or pt');
  const root = resolve(flags.stacks);
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new UsageError(`shots dir not found: ${flags.stacks}`);
  const width = Number(flags.width ?? 360);
  if (!(width > 0)) throw new UsageError('--width must be a positive number');
  const only = flags.screens ? flags.screens.split(',').map((x) => x.trim()).filter(Boolean) : null;
  const screenOf = (key) => key.split('-')[0];

  // columns: stack dirs (known order first); android- files split into their own column
  const dirs = readdirSync(root).filter((d) => statSync(join(root, d)).isDirectory() && !d.startsWith('_') && imgFiles(join(root, d)).length);
  dirs.sort((a, b) => { const ia = STACK_ORDER.indexOf(a), ib = STACK_ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b); });
  if (!dirs.length) throw new UsageError(`no <stack>/*.png folders in ${flags.stacks}`);
  const cols = [];
  for (const d of dirs) {
    const base = STACK_NAME[d] ?? d;
    const main = new Map(), and = new Map();
    for (const f of imgFiles(join(root, d))) {
      const stem = basename(f, extname(f));
      if (stem.startsWith('android-')) and.set(stem.slice(8), join(root, d, f)); else main.set(stem, join(root, d, f));
    }
    if (main.size) cols.push({ name: base, files: main });
    if (and.size) cols.push({ name: `${base} · Android`, files: and });
  }

  // optional comp column (image comps only; HTML comps are skipped)
  let comps = null;
  if (flags.comps) {
    const cd = resolve(flags.comps);
    if (!existsSync(cd)) throw new UsageError(`comps dir not found: ${flags.comps}`);
    const files = imgFiles(cd);
    if (files.length) comps = new Map(files.map((f) => [basename(f, extname(f)), join(cd, f)]));
    else console.error(`warning: no image comps in ${flags.comps} (HTML comps need a screenshot first); comp column skipped`);
  }

  // rows: screen order = --screens order, else first seen; variants light, dark, xxl, then the rest
  const keys = [...new Set(cols.flatMap((c) => [...c.files.keys()]))];
  const rows = keys.filter((k) => !only || only.includes(screenOf(k)));
  if (!rows.length) throw new UsageError(`--screens matched nothing (${(only ?? []).join(', ')})`);
  const vIdx = (k) => { const v = k.split('-').slice(1).join('-'); const i = VARIANT_ORDER.indexOf(v); return i < 0 ? (v ? 50 : -1) : i; };
  const sIdx = (k) => (only ? only.indexOf(screenOf(k)) : 0);
  const seen = keys.map(screenOf);
  rows.sort((a, b) => sIdx(a) - sIdx(b) || seen.indexOf(screenOf(a)) - seen.indexOf(screenOf(b)) || vIdx(a) - vIdx(b) || a.localeCompare(b));
  const rowLabel = (k) => { const [s, ...v] = k.split('-'); const vv = v.join('-'); return { screen: LB[s] ?? cap(s), variant: vv ? (LB[vv] ?? vv) : '' }; };

  const sh = shrinker(width);
  let missing = 0;
  const img = (p, alt) => { const { mime, buf } = sh.read(p); return `<img src="data:${mime};base64,${buf.toString('base64')}" alt="${esc(alt)}">`; };
  const cell = (map, k, alt) => { const p = map.get(k); if (p) return `<td>${img(p, alt)}</td>`; missing++; return `<td><div class="miss"><b>${L.missing}</b><span>${esc(alt)}</span></div></td>`; };

  const brand = cfg.brandColor ?? '#2563D9', ink = cfg.ink ?? '#16202E', canvas = cfg.canvas ?? '#F4F6FA';
  for (const [k, v] of [['brandColor', brand], ['ink', ink], ['canvas', canvas]]) if (!HEX.test(v)) throw new UsageError(`config.${k} must be a #hex color`);
  const MIMEF = { '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2' };
  const faces = (cfg.fontFaces ?? []).map((f) => {
    let src = f.src;
    if (!/^(https?:|data:)/.test(src)) {
      const p = [src, resolve(cfgDir, src)].find((x) => existsSync(x));
      if (!p) throw new UsageError(`font not found: ${src}`);
      src = `data:${MIMEF[extname(p).toLowerCase()] ?? 'font/ttf'};base64,${readFileSync(p).toString('base64')}`;
    }
    return `@font-face{font-family:"${esc(f.family)}";src:url("${src}");font-weight:${f.weight ?? 400};font-display:swap}`;
  }).join('\n');
  const fam = cfg.fontFaces?.[0]?.family;
  const fontStack = `${fam ? `"${esc(fam)}",` : ''}system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
  const fgBrand = onColor(brand, ink, canvas);
  const w = Math.min(width, 200);

  const head = `<tr><th class="rowh">${L.screen}</th>${comps ? `<th><span class="badge">&#10003;</span>${L.comp}</th>` : ''}${cols.map((c, i) => `<th><span class="badge">${i + 1}</span>${esc(c.name)}</th>`).join('')}</tr>`;
  const body = rows.map((k) => {
    const r = rowLabel(k);
    const alt = `${r.screen} ${r.variant}`.trim();
    return `<tr><th class="rowh" scope="row"><b>${esc(r.screen)}</b>${r.variant ? `<span>${esc(r.variant)}</span>` : ''}</th>${comps ? cell(comps, k, alt) : ''}${cols.map((c) => cell(c.files, k, `${c.name}: ${alt}`)).join('')}</tr>`;
  }).join('\n');
  sh.done();

  const html = `<!doctype html>
<html lang="${lang === 'en' ? 'en' : 'pt-BR'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(cfg.title ?? L.title)}</title>
<style>
${faces}
:root{--brand:${brand};--ink:${ink};--canvas:${canvas};--line:color-mix(in srgb,${ink} 14%,${canvas});--soft:color-mix(in srgb,${ink} 6%,${canvas});--mute:color-mix(in srgb,${ink} 62%,${canvas})}
*{box-sizing:border-box}
body{margin:0;background:var(--canvas);color:var(--ink);font-family:${fontStack};line-height:1.5}
main{max-width:1240px;margin:0 auto;padding:40px 20px 80px}
h1{font-size:clamp(28px,4vw,44px);line-height:1.1;margin:0 0 12px}
.lead{font-size:18px;color:var(--mute);max-width:62ch;margin:0 0 8px}
section{margin-top:48px}
h2{font-size:22px;margin:0 0 4px}
.note{margin:0 0 16px;color:var(--mute);font-size:15px}
.wrap{container-type:inline-size;overflow-x:auto;border:1px solid var(--line);border-radius:16px;background:var(--canvas)}
table{border-collapse:separate;border-spacing:0;min-width:100%}
th,td{padding:12px;text-align:center;vertical-align:top;border-bottom:1px solid var(--line)}
tr:last-child>*{border-bottom:0}
thead th{background:var(--canvas);font-size:14px;white-space:nowrap}
.badge{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--ink);color:var(--canvas);font-weight:700;font-size:13px;margin-right:8px;vertical-align:middle}
.rowh{position:sticky;left:0;background:var(--soft);text-align:left;min-width:110px;z-index:2;font-weight:400}
.rowh b{display:block}.rowh span{display:block;font-size:13px;color:var(--mute)}
td img{display:block;width:var(--cw);max-width:none;height:auto;border-radius:14px;border:1px solid var(--line)}
.miss{width:var(--cw);aspect-ratio:1206/2622;border:2px dashed #c0392b;border-radius:14px;background:repeating-linear-gradient(45deg,transparent 0 10px,color-mix(in srgb,#c0392b 8%,transparent) 10px 20px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:10px;color:#c0392b;font-size:12px}
.miss b{font-size:15px;text-transform:uppercase;letter-spacing:.06em}
.ask{margin-top:56px;border:2px solid var(--ink);border-radius:16px;padding:24px;background:var(--brand);color:${fgBrand}}
.ask h2{margin:0 0 8px}
.ask p{margin:0;font-size:18px}
</style>
</head>
<body>
<main>
<h1>${esc(cfg.title ?? L.title)}</h1>
<p class="lead">${esc(cfg.lead ?? L.lead)}</p>
<section><h2>${L.grid}</h2><p class="note">${L.note}</p><div class="wrap"><table style="--cw:clamp(150px, calc((100cqw - 140px) / ${cols.length + (comps ? 1 : 0)} - 26px), ${w}px)"><thead>${head}</thead><tbody>
${body}
</tbody></table></div></section>
<div class="ask"><h2>${L.ask}</h2>${cfg.ask ? `<p>${esc(cfg.ask)}</p>` : ''}</div>
</main>
</body>
</html>
`;
  writeFileSync(flags.out, html);
  console.log(`wrote ${flags.out} (${cols.length} columns${comps ? ' + comps' : ''}, ${rows.length} rows, ${missing} missing, ${(html.length / 1024).toFixed(0)} KB${sh.ok ? '' : ', images not downscaled: no ImageMagick'})`);
}

cli(HELP, { strings: ['out', 'stacks', 'comps', 'screens', 'width'], defaults: { out: 'present.html' }, positionals: 0 }, ({ flags, pos }) => {
  const cfgPath = pos[0];
  if (flags.stacks) {
    let scfg = {};
    if (cfgPath) {
      if (!existsSync(cfgPath)) throw new UsageError(`config not found: ${cfgPath}`);
      try { scfg = JSON.parse(readFileSync(cfgPath, 'utf8')); } catch (e) { throw new UsageError(`bad JSON in ${cfgPath}: ${e.message}`); }
    }
    return stacksMode(flags, scfg, cfgPath ? dirname(resolve(cfgPath)) : process.cwd());
  }
  if (!cfgPath) throw new UsageError('missing required argument');
  if (!existsSync(cfgPath)) throw new UsageError(`config not found: ${cfgPath}`);
  let cfg;
  try { cfg = JSON.parse(readFileSync(cfgPath, 'utf8')); } catch (e) { throw new UsageError(`bad JSON in ${cfgPath}: ${e.message}`); }
  const L = T[cfg.lang ?? 'en'];
  if (!L) throw new UsageError('lang must be en or pt');
  for (const k of ['brandColor', 'ink', 'canvas']) if (!HEX.test(cfg[k] ?? '')) throw new UsageError(`config.${k} must be a #hex color`);
  if (!Array.isArray(cfg.options) || !cfg.options.length) throw new UsageError('config.options must be a non-empty array');
  const { brandColor: brand, ink, canvas } = cfg;
  const contexts = cfg.contexts ?? ['big', 'whatsapp', 'sizes', 'header', 'dark', 'brand'];
  const known = ['big', 'whatsapp', 'sizes', 'header', 'dark', 'brand', 'appicon', 'screens'];
  for (const c of contexts) if (!known.includes(c)) throw new UsageError(`unknown context: ${c}`);

  const here = dirname(resolve(cfgPath));
  const find = (p) => (existsSync(p) ? p : existsSync(resolve(here, p)) ? resolve(here, p) : p);
  const opts = cfg.options.map((o, i) => ({
    ...o, n: i + 1,
    symbol: o.symbol ? readSvg(find(o.symbol)) : null,
    lockup: o.lockup ? readSvg(find(o.lockup)) : null,
  }));
  const IMG = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
  for (const o of opts) {
    o.shots = (o.screens ?? []).map((sc) => {
      const p = find(sc.src);
      if (!existsSync(p)) throw new UsageError(`screen not found: ${sc.src}`);
      const mime = IMG[extname(p).toLowerCase()];
      if (!mime) throw new UsageError(`screen must be png/jpg/webp: ${sc.src}`);
      return { caption: sc.caption ?? '', uri: `data:${mime};base64,${readFileSync(p).toString('base64')}` };
    });
    if (!o.symbol && !o.lockup && !o.shots.length) throw new UsageError(`option ${o.n} (${o.name ?? o.id}) needs a symbol, a lockup or screens`);
  }

  // fonts
  const MIME = { '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2' };
  const faces = (cfg.fontFaces ?? []).map((f) => {
    let src = f.src;
    if (!/^(https?:|data:)/.test(src)) {
      const p = find(src);
      if (!existsSync(p)) throw new UsageError(`font not found: ${src}`);
      src = `data:${MIME[extname(p).toLowerCase()] ?? 'font/ttf'};base64,${readFileSync(p).toString('base64')}`;
    }
    return `@font-face{font-family:"${esc(f.family)}";src:url("${src}");font-weight:${f.weight ?? 400};font-display:swap}`;
  }).join('\n');
  const fam = cfg.fontFaces?.[0]?.family;
  const fontStack = `${fam ? `"${esc(fam)}",` : ''}system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;

  const brandName = cfg.brandName ?? cfg.title ?? 'Marca';
  const fgBrand = onColor(brand, ink, canvas);
  const badge = (o) => `<span class="badge">${o.n}</span>`;
  const cellHead = (o) => `<div class="cellhead">${badge(o)}<span class="oname">${esc(o.name ?? o.id)}</span>${o.recommended ? `<span class="rec">${L.recommended}</span>` : ''}</div>`;
  const none = `<div class="none">${L.none}</div>`;
  const art = (o) => o.symbol ?? o.lockup; // symbol if any, else lockup for avatar-like use

  const render = {
    big: (o) => !o.symbol && !o.lockup ? none : `<div class="panel big">${o.symbol ? `<figure>${inline(o.symbol, { style: 'height:140px', cls: 'ink' })}<figcaption>${L.symbol}</figcaption></figure>` : ''}${o.lockup ? `<figure>${inline(o.lockup, { style: 'height:100px', cls: 'ink' })}<figcaption>${L.lockup}</figcaption></figure>` : ''}</div>`,
    whatsapp: (o) => {
      if (!o.symbol) return none;
      const av = avatar(o.symbol, { bg: brand, fg: fgBrand });
      return `<div class="panel wa"><div class="chat"><div class="chatrow"><span class="av" style="width:52px;height:52px">${av}</span><div class="chatbody"><div class="chatline"><b>${esc(brandName)}</b><span class="time">${L.time}</span></div><div class="msg">${L.msg}</div></div></div></div></div>`;
    },
    sizes: (o) => {
      const av = o.symbol ? (px) => `<span class="av" style="width:${px}px;height:${px}px">${avatar(o.symbol, { bg: brand, fg: fgBrand })}</span>` : null;
      if (!av) return none;
      return `<div class="panel sizes">${av(96)}${av(40)}<span class="sym">${inline(o.symbol, { style: 'height:32px', color: ink })}</span><span class="sym">${inline(o.symbol, { style: 'height:16px', color: ink })}</span></div>`;
    },
    header: (o) => {
      const l = o.lockup ?? o.symbol;
      if (!l) return none;
      return `<div class="panel hdr"><div class="site"><span class="logo">${inline(l, { style: 'height:26px', color: ink })}</span><nav>${L.nav.map((n) => `<a>${esc(n)}</a>`).join('')}</nav><span class="cta" style="background:${brand};color:${fgBrand}">${esc(L.cta)}</span></div></div>`;
    },
    dark: (o) => !(o.lockup ?? o.symbol) ? none : `<div class="panel" style="background:${ink}">${inline(o.lockup ?? o.symbol, { style: `height:${o.lockup ? 90 : 120}px`, color: canvas })}</div>`,
    screens: (o) => (o.shots.length ? `<div class="panel shots">${o.shots.map((sh) => `<figure><img src="${sh.uri}" alt="${esc(sh.caption)}"><figcaption>${esc(sh.caption)}</figcaption></figure>`).join('')}</div>` : none),
    appicon: (o) => {
      if (!o.symbol) return none;
      const tile = (bg, fg, scale, shape, label, px = 60) => `<figure class="ai"><span class="ico ${shape}" style="width:${px}px;height:${px}px">${appIcon(o.symbol, { bg, fg, scale })}</span><figcaption>${label}</figcaption></figure>`;
      return `<div class="panel home">${tile(brand, fgBrand, 0.56, 'ios', L.iosLight)}${tile('#1c1c1e', brand, 0.56, 'ios', L.iosDark)}${tile('#2c2c2e', '#c7c7cc', 0.56, 'ios', L.iosTinted)}${tile(brand, fgBrand, 0.5, 'and', L.android)}${tile(brand, fgBrand, 0.56, 'ios', L.small, 29)}</div>`;
    },
    brand: (o) => !(o.lockup ?? o.symbol) ? none : `<div class="panel" style="background:${brand}">${inline(o.lockup ?? o.symbol, { style: `height:${o.lockup ? 90 : 120}px`, color: fgBrand })}</div>`,
  };
  const notes = { screens: L.screensNote, appicon: L.appiconNote, big: L.bigNote, whatsapp: L.waNote, sizes: L.sizesNote, header: L.headerNote, dark: L.darkNote, brand: L.brandNote };

  const sections = contexts.map((c) => `<section><h2>${L[c]}</h2><p class="note">${notes[c]}</p><div class="grid${c === 'screens' ? ' one' : ''}">${opts.map((o) => `<div class="cell${o.recommended ? ' is-rec' : ''}">${cellHead(o)}${render[c](o)}</div>`).join('')}</div></section>`).join('\n');

  const optList = `<section><h2>${L.option}s</h2><div class="grid">${opts.map((o) => `<div class="cell${o.recommended ? ' is-rec' : ''}">${cellHead(o)}<p class="desc">${esc(o.desc ?? '')}</p></div>`).join('')}</div></section>`;

  const html = `<!doctype html>
<html lang="${cfg.lang === 'en' ? 'en' : 'pt-BR'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(cfg.title ?? 'Comparison')}</title>
<style>
${faces}
:root{--brand:${brand};--ink:${ink};--canvas:${canvas};--line:color-mix(in srgb,${ink} 14%,${canvas});--soft:color-mix(in srgb,${ink} 6%,${canvas});--mute:color-mix(in srgb,${ink} 62%,${canvas})}
*{box-sizing:border-box}
body{margin:0;background:var(--canvas);color:var(--ink);font-family:${fontStack};line-height:1.5}
main{max-width:1240px;margin:0 auto;padding:40px 20px 80px}
h1{font-size:clamp(28px,4vw,44px);line-height:1.1;margin:0 0 12px}
.lead{font-size:18px;color:var(--mute);max-width:62ch;margin:0 0 8px}
section{margin-top:48px}
h2{font-size:22px;margin:0 0 4px}
.note{margin:0 0 16px;color:var(--mute);font-size:15px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:20px}
@media (max-width:420px){.grid{grid-template-columns:1fr}}
.cell{border:1px solid var(--line);border-radius:16px;padding:16px;background:var(--canvas);min-width:0}
.cell.is-rec{border-color:var(--ink);box-shadow:0 0 0 2px var(--brand)}
.cellhead{display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.badge{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ink);color:var(--canvas);font-weight:700;font-size:15px;flex:none}
.oname{font-weight:700}
.rec{margin-left:auto;background:var(--brand);color:${fgBrand};font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;letter-spacing:.02em}
.desc{margin:0;color:var(--mute)}
.panel{border-radius:12px;background:var(--soft);padding:24px;min-height:140px;display:flex;align-items:center;justify-content:center;gap:24px;flex-wrap:wrap;overflow:hidden}
.panel svg{display:block;max-width:100%}
.big figure{margin:0;text-align:center}
.big figcaption{margin-top:8px;font-size:12px;color:var(--mute)}
.ink{color:var(--ink)}
.none{color:var(--mute);font-size:14px;padding:24px;border:1px dashed var(--line);border-radius:12px;text-align:center}
.av{display:inline-block;border-radius:50%;overflow:hidden;flex:none}
.av svg{width:100%;height:100%}
.sizes{gap:28px}
.sizes .sym{display:inline-flex}
.wa{background:#e9e4da;justify-content:stretch}
.chat{width:100%;background:#fff;border-radius:10px;padding:10px 12px;color:#111}
.chatrow{display:flex;align-items:center;gap:12px}
.chatbody{flex:1;min-width:0}
.chatline{display:flex;justify-content:space-between;gap:8px}
.chatline .time{font-size:12px;color:#667781}
.msg{font-size:14px;color:#667781;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hdr{justify-content:stretch;background:var(--soft);container-type:inline-size}
.site{width:100%;display:flex;align-items:center;gap:24px;background:var(--canvas);border-radius:10px;padding:12px 16px;border:1px solid var(--line)}
.site .logo{flex-shrink:0;display:flex}.site nav{display:flex;gap:16px;margin-left:auto;font-size:13px;color:var(--mute);white-space:nowrap}.site .cta{flex-shrink:0;white-space:nowrap}
@container (max-width:520px){.site nav{display:none}.site .cta{margin-left:auto}}
.cta{font-size:14px;font-weight:700;padding:8px 16px;border-radius:999px;white-space:nowrap}
@media (max-width:520px){.site nav{display:none}.cta{margin-left:auto}}
.grid.one{grid-template-columns:1fr}
.shots{gap:12px;align-items:flex-start;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto}
.shots figure{margin:0;flex:none;text-align:center}.shots img{height:min(560px,70vh);width:auto;display:block;border-radius:20px;border:1px solid var(--line)}
.shots figcaption{margin-top:6px;font-size:12px;color:var(--mute)}
.home{background:#3b4a5a;gap:18px;align-items:flex-end}
.ai{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px}
.ai figcaption{font-size:11px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.4)}
.ico{display:block;overflow:hidden;flex:none}.ico svg{width:100%;height:100%;display:block}
.ico.ios{border-radius:22.37%}.ico.and{border-radius:50%}
.ask{margin-top:56px;border:2px solid var(--ink);border-radius:16px;padding:24px;background:var(--brand);color:${fgBrand}}
.ask h2{margin:0 0 8px}
.ask p{margin:0;font-size:18px}
</style>
</head>
<body>
<main>
<h1>${esc(cfg.title ?? '')}</h1>
<p class="lead">${esc(cfg.lead ?? '')}</p>
${optList}
${sections}
<div class="ask"><h2>${L.ask}</h2><p>${esc(cfg.ask ?? '')}</p></div>
</main>
</body>
</html>
`;
  writeFileSync(flags.out, html);
  console.log(`wrote ${flags.out} (${opts.length} options, ${contexts.length} contexts, ${(html.length / 1024).toFixed(0)} KB)`);
});
