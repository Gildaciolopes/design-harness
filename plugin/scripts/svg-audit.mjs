#!/usr/bin/env node
import { cli } from './lib/cli.mjs';
import { readSvg } from './lib/svg.mjs';
import { auditSvg } from './lib/audit.mjs';
import { basename } from 'node:path';

const HELP = `
svg-audit.mjs <in.svg> [--json]

Static checks on a logo SVG. Prints PASS/WARN/FAIL lines plus viewBox, colors,
element counts and estimated bbox/margins.
Exit: 0 no FAIL (WARNs allowed), 1 any FAIL or usage error, 2 crash.
`;

cli(HELP, { bools: ['json'], positionals: 1 }, ({ flags, pos }) => {
  const file = pos[0];
  const r = auditSvg(readSvg(file), basename(file));
  if (flags.json) {
    console.log(JSON.stringify({ file, ...r }, null, 2));
  } else {
    for (const c of r.checks) console.log(`${c.level.padEnd(4)} ${c.id}: ${c.msg}`);
    const i = r.info, f = (n) => +n.toFixed(2);
    console.log('');
    console.log(`container: ${i.container ? 'yes' : 'no'}`);
    console.log(`viewBox:  ${i.viewBox?.join(' ') ?? '(none)'}`);
    console.log(`colors:   ${i.colors.join(', ') || '(none)'}`);
    console.log(`elements: ${Object.entries(i.elements).map(([k, v]) => `${k}=${v}`).join(' ')}`);
    if (i.bbox) console.log(`bbox:     x ${f(i.bbox.minX)}..${f(i.bbox.maxX)}  y ${f(i.bbox.minY)}..${f(i.bbox.maxY)} (approx)`);
    if (i.margins) console.log(`margins:  ${Object.entries(i.margins).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}%`).join('  ')}`);
    console.log(`\n${r.fails} FAIL, ${r.warns} WARN`);
  }
  return r.fails ? 1 : 0;
});
