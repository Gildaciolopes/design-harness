// Tiny CLI helper: arg parsing, --help, exit codes (0 ok, 1 findings/usage, 2 crash).
export class UsageError extends Error {}

// spec: { strings: ['out', ...], bools: ['json', ...], defaults: {...}, positionals: n }
export function parseArgs(argv, spec) {
  const strings = new Set(spec.strings ?? []);
  const bools = new Set(spec.bools ?? []);
  const flags = { ...(spec.defaults ?? {}) };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { flags.help = true; continue; }
    if (a.startsWith('--')) {
      let [k, v] = a.slice(2).split(/=(.*)/s);
      if (bools.has(k)) { flags[k] = true; continue; }
      if (!strings.has(k)) throw new UsageError(`unknown option --${k}`);
      if (v === undefined) {
        v = argv[++i];
        if (v === undefined) throw new UsageError(`--${k} needs a value`);
      }
      flags[k] = v;
    } else pos.push(a);
  }
  return { flags, pos };
}

export async function cli(help, spec, main) {
  try {
    const args = parseArgs(process.argv.slice(2), spec);
    if (args.flags.help) { console.log(help.trim()); process.exit(0); }
    if (spec.positionals != null && args.pos.length < spec.positionals)
      throw new UsageError('missing required argument');
    const code = await main(args);
    process.exit(code ?? 0);
  } catch (e) {
    if (e instanceof UsageError) {
      console.error(`error: ${e.message}\n\n${help.trim()}`);
      process.exit(1);
    }
    console.error(`crash: ${e?.stack ?? e}`);
    process.exit(2);
  }
}
