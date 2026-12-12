#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ensureDir } from './lib/svg.mjs';

const HELP = `
font-fetch.mjs <family> [--weight 400] [--style normal] [--out dir]

Downloads the latin-subset TTF from Fontsource (https://api.fontsource.org/v1/fonts/<id>)
into --out (default ./brand/fonts/) and prints license info.
Exit: 0 ok, 1 usage error (unknown family/weight/style), 2 crash/network.
`;

cli(HELP, { strings: ['weight', 'style', 'out'], defaults: { weight: '400', style: 'normal', out: 'brand/fonts' }, positionals: 1 }, async ({ flags, pos }) => {
  const family = pos.join(' ');
  const id = family.toLowerCase().trim().replace(/\s+/g, '-');
  const res = await fetch(`https://api.fontsource.org/v1/fonts/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(20000) });
  if (res.status === 404) throw new UsageError(`font "${id}" not found on Fontsource`);
  if (!res.ok) throw new Error(`Fontsource API HTTP ${res.status}`);
  const meta = await res.json();

  const byWeight = meta.variants?.[flags.weight];
  if (!byWeight) throw new UsageError(`weight ${flags.weight} unavailable; have: ${(meta.weights ?? []).join(', ')}`);
  const bySubset = byWeight[flags.style];
  if (!bySubset) throw new UsageError(`style ${flags.style} unavailable at ${flags.weight}; have: ${Object.keys(byWeight).join(', ')}`);
  const urls = bySubset.latin?.url;
  if (!urls) throw new UsageError(`no latin subset; subsets: ${Object.keys(bySubset).join(', ')}`);
  const fmt = urls.ttf ? 'ttf' : urls.woff ? 'woff' : null;
  if (!fmt) throw new UsageError(`no ttf/woff url (only ${Object.keys(urls).join(', ')})`);

  const file = await fetch(urls[fmt], { signal: AbortSignal.timeout(30000) });
  if (!file.ok) throw new Error(`download failed: HTTP ${file.status} ${urls[fmt]}`);
  const data = Buffer.from(await file.arrayBuffer());
  ensureDir(flags.out);
  const dest = join(flags.out, `${id}-${flags.weight}-${flags.style}.${fmt}`);
  writeFileSync(dest, data);
  if (fmt !== 'ttf') console.log('note: no TTF published for this font; saved woff instead');
  console.log(`${dest} (${data.length} bytes)`);
  const lic = typeof meta.license === 'object' ? JSON.stringify(meta.license) : meta.license;
  console.log(`family:  ${meta.family}\nlicense: ${lic ?? '(not in API response)'}\nsource:  ${meta.source ?? '-'}\nversion: ${meta.version ?? '-'}  type: ${meta.type ?? '-'}`);
});
