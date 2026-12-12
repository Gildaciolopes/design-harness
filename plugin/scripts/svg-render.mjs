#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { readSvg, renderPng, ensureDir } from './lib/svg.mjs';
import { basename, dirname, extname, join } from 'node:path';
import { statSync } from 'node:fs';

const HELP = `
svg-render.mjs <in.svg> [--sizes 1024,256,64,32,16] [--out dir] [--bg #fff|transparent]

Renders PNGs with resvg, named <base>@<N>.png. Default out = <dir of svg>/_render/.
Default background: transparent.
Exit: 0 ok, 1 usage error, 2 crash.
`;

cli(HELP, { strings: ['sizes', 'out', 'bg'], defaults: { sizes: '1024,256,64,32,16', bg: 'transparent' }, positionals: 1 }, ({ flags, pos }) => {
  const file = pos[0];
  readSvg(file);
  const sizes = flags.sizes.split(',').map((s) => parseInt(s, 10));
  if (sizes.some((n) => !(n > 0))) throw new UsageError(`bad --sizes: ${flags.sizes}`);
  const out = flags.out ?? join(dirname(file), '_render');
  ensureDir(out);
  const base = basename(file, extname(file));
  for (const n of sizes) {
    const png = join(out, `${base}@${n}.png`);
    renderPng(file, png, n, flags.bg);
    console.log(`${png} (${statSync(png).size} bytes)`);
  }
});
