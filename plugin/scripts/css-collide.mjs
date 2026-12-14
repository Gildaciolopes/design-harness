#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { readFileSync } from 'node:fs';

const HELP = `
css-collide.mjs <file.css...> [--max-len 3] [--allow a,b] [--json]

Finds class names styled at top level (no ancestor/compound context) in several
distant places of one CSS, where later rules silently override earlier ones
(e.g. .tl used for a camera corner and later for a success list).
  FAIL  same class + pseudo + @media styled top-level in 2+ rules more than 40
        lines apart (and not adjacent) setting the same property to different values.
  WARN  short (<= --max-len chars, default 3) or generic name (in, on, tl, who, wa, ok,
        new, item, card, box, title, text, wrap) styled top-level in 2+ separate
        sections (clusters of rules > 40 lines apart, outside @media).
Compound-only uses (.pill.open) and descendant uses (.hero .who) are context, not top level.
Skips @keyframes / @font-face bodies; descends @media/@supports/@layer/@container.
--allow a,b   class names to ignore.   --json   machine output.
Exit: 0 ok (WARNs allowed), 1 any FAIL or usage error, 2 crash.
`;

const GAP = 40;
const GENERIC = new Set(['in', 'on', 'tl', 'who', 'wa', 'ok', 'new', 'item', 'card', 'box', 'title', 'text', 'wrap']);
const SKIP_AT = /^@(-\w+-)?(keyframes|font-face|property|page|counter-style|font-feature-values|view-transition)\b/i;

// Replace comments and string contents with spaces/underscores; keep offsets and newlines.
function clean(src) {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      let j = src.indexOf('*/', i + 2);
      j = j < 0 ? src.length : j + 2;
      out += src.slice(i, j).replace(/[^\n]/g, ' ');
      i = j - 1;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      out += c + src.slice(i + 1, j).replace(/[^\n]/g, '_') + (src[j] === c ? c : '');
      i = src[j] === c ? j : j - 1;
    } else out += c;
  }
  return out;
}

function matchBrace(s, open) {
  let d = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '{') d++;
    else if (s[i] === '}' && --d === 0) return i;
  }
  return s.length - 1;
}

function parseDecls(body) {
  let flat = '', d = 0;
  for (const c of body) {
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) flat += ';'; }
    else if (d === 0) flat += c;
  }
  const decls = {};
  let depth = 0, cur = '';
  const push = () => {
    const m = cur.match(/^\s*([\w-]+)\s*:([^]*)$/);
    if (m) decls[m[1].toLowerCase()] = m[2].replace(/\s+/g, ' ').replace(/\s*!important\s*$/i, ' !important').trim().toLowerCase();
    cur = '';
  };
  for (const c of flat) {
    if (c === '(') depth++;
    else if (c === ')') depth--;
    if (c === ';' && depth <= 0) push(); else cur += c;
  }
  push();
  return decls;
}

// -> [{ cls, ctx, pseudo }]
function analyseSelector(sel) {
  let s = sel;
  for (let p; p !== s;) { p = s; s = s.replace(/\([^()]*\)/g, ''); }
  s = s.replace(/\[[^\]]*\]/g, '');
  const res = [];
  for (const part of s.split(',')) {
    const comps = part.replace(/\s*[>+~]\s*/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!comps.length) continue;
    const classesOf = (c) => [...c.matchAll(/\.((?:\\.|[\w-])+)/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));
    const idsOf = (c) => [...c.matchAll(/#([\w-]+)/g)].map((m) => '#' + m[1]);
    const subject = comps[comps.length - 1];
    const anc = comps.slice(0, -1).flatMap((c) => [...classesOf(c), ...idsOf(c)]);
    const pseudo = (subject.match(/::?[\w-]+/g) ?? []).join('');
    const own = classesOf(subject);
    for (const cls of own) {
      const ctx = [...anc, ...own.filter((o) => o !== cls), ...idsOf(subject)];
      res.push({ cls, ctx: [...new Set(ctx)].sort().join(' '), pseudo });
    }
  }
  return res;
}

function parseCss(file, src) {
  const s = clean(src);
  const lineAt = (off) => s.slice(0, off).split('\n').length;
  const rules = [];
  const stack = [];
  let prel = 0, idx = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{') {
      const raw = s.slice(prel, i);
      const prelude = raw.trim();
      if (prelude.startsWith('@')) {
        if (SKIP_AT.test(prelude)) i = matchBrace(s, i);
        else stack.push(prelude.replace(/\s+/g, ' ').toLowerCase());
        prel = i + 1;
      } else {
        const end = matchBrace(s, i);
        const line = lineAt(prel + raw.length - raw.trimStart().length);
        const decls = parseDecls(s.slice(i + 1, end));
        const media = stack.filter((a) => /^@(media|supports|container)/.test(a)).join(' ');
        for (const a of analyseSelector(prelude)) rules.push({ ...a, line, media, decls, idx, file });
        idx++;
        i = end; prel = end + 1;
      }
    } else if (c === '}') { stack.pop(); prel = i + 1; }
    else if (c === ';') prel = i + 1;
  }
  return rules;
}

function clusters(lines) {
  const sorted = [...new Set(lines)].sort((a, b) => a - b);
  const out = [];
  for (const l of sorted) {
    const last = out[out.length - 1];
    if (last && l - last[last.length - 1] <= GAP) last.push(l); else out.push([l]);
  }
  return out;
}

function analyse(rules, { maxLen, allow }) {
  const byClass = new Map();
  for (const r of rules) {
    if (allow.has(r.cls)) continue;
    if (!byClass.has(r.cls)) byClass.set(r.cls, []);
    byClass.get(r.cls).push(r);
  }
  const findings = [];
  for (const [cls, rs] of byClass) {
    const top = rs.filter((r) => r.ctx === '');
    if (top.length < 2) continue;
    const contexts = {};
    for (const r of rs) (contexts[r.ctx || '(top)'] ??= []).push(`${r.line}`);
    for (const k in contexts) contexts[k] = [...new Set(contexts[k])];

    const conflicts = [];
    for (let a = 0; a < top.length; a++) for (let b = a + 1; b < top.length; b++) {
      const x = top[a], y = top[b];
      if (x.file !== y.file || x.pseudo !== y.pseudo || x.media !== y.media) continue;
      if (Math.abs(x.line - y.line) <= GAP || Math.abs(x.idx - y.idx) <= 1) continue;
      const props = Object.keys(x.decls).filter((p) => p in y.decls && x.decls[p] !== y.decls[p]);
      if (props.length) conflicts.push({
        a: x.line, b: y.line, pseudo: x.pseudo, media: x.media,
        props: props.map((p) => `${p}: ${x.decls[p]} -> ${y.decls[p]}`),
      });
    }
    const flagged = cls.length <= maxLen || GENERIC.has(cls);
    const sections = clusters(top.filter((r) => !r.media).map((r) => r.line));
    if (conflicts.length) findings.push({ level: 'FAIL', cls, contexts, conflicts, short: flagged });
    else if (flagged && sections.length > 1)
      findings.push({ level: 'WARN', cls, contexts, sections: sections.map((c) => c[0]) });
  }
  return findings.sort((a, b) => (a.level === b.level ? a.cls.localeCompare(b.cls) : a.level === 'FAIL' ? -1 : 1));
}

await cli(HELP, { strings: ['max-len', 'allow'], bools: ['json'], defaults: { 'max-len': '3' }, positionals: 1 }, ({ flags, pos }) => {
  const maxLen = Number(flags['max-len']);
  if (!Number.isFinite(maxLen)) throw new UsageError('--max-len must be a number');
  const allow = new Set(String(flags.allow ?? '').split(',').map((x) => x.trim().replace(/^\./, '')).filter(Boolean));
  const results = pos.map((file) => {
    let src;
    try { src = readFileSync(file, 'utf8'); } catch (e) { throw new UsageError(`cannot read ${file}: ${e.message}`); }
    return { file, findings: analyse(parseCss(file, src), { maxLen, allow }) };
  });
  const fails = results.some((r) => r.findings.some((f) => f.level === 'FAIL'));
  if (flags.json) { console.log(JSON.stringify(results, null, 2)); return fails ? 1 : 0; }
  for (const { file, findings } of results) {
    if (!findings.length) { console.log(`OK   ${file}: no class collisions`); continue; }
    console.log(`${file}`);
    for (const f of findings) {
      console.log(`${f.level} .${f.cls}`);
      console.log(`     contexts: ${Object.entries(f.contexts).map(([k, v]) => `${k} L${v.join(',L')}`).join(' | ')}`);
      if (f.conflicts) for (const c of f.conflicts)
        console.log(`     L${c.a} vs L${c.b}${c.pseudo ? ' ' + c.pseudo : ''}${c.media ? ' ' + c.media : ''}: ${c.props.join('; ')}`);
      else console.log(`     top-level sections start at L${f.sections.join(', L')}`);
      console.log(`     fix: prefix per component, e.g. .${f.cls} -> .<component>-${f.cls} (or scope under a parent: .<component> .${f.cls})`);
    }
  }
  return fails ? 1 : 0;
});
