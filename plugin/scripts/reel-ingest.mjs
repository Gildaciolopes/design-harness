#!/usr/bin/env node
import { cli, UsageError } from './lib/cli.mjs';
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';

const HELP = `
reel-ingest.mjs <url> --slug <kebab-name> [--root references/reels] [--lang auto] [--model path.bin] [--every 2] [--no-index]

Ingest one reel into <root>/<slug>/: video.mp4, caption.txt, transcript.txt, frames/tNNN.NNs.jpg, contact-sheet.jpg.
  --model  whisper ggml model (default ~/.cache/whisper/ggml-large-v3-turbo-q5_0.bin; falls back to
           ~/.cache/whisper-cpp/ggml-small.bin, else transcript is skipped with a WARN)
  --every  seconds between frames (default 2)
  --no-index  do not append a stub to INDEX.md
  --index <path>  (testing) INDEX.md to edit instead of <root>/INDEX.md
Appends a stub under "## Pending critique" in INDEX.md unless the slug already exists there.
Raw material is gitignored: never commit it. Tracking query params are stripped from every URL written.
Needs on PATH: yt-dlp, ffmpeg, ffprobe, whisper-cli. Exit: 0 ok, 1 usage error, 2 crash.
`;

const sh = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} failed (${r.status}): ${(r.stderr || '').slice(-600)}`);
  return r;
};
const clean = (u) => { const x = new URL(u); x.search = ''; x.hash = ''; return x.href.replace(/\/$/, ''); };

// Meaningful first sentence(s) of a caption/transcript: no hashtags, mentions, CJK, emoji, CTAs, dot runs.
// The CTA list also holds Portuguese tokens (link na bio, comenta, segue, siga, salva) on purpose: many source reels are Brazilian.
const CTA = /link (in|na) (the )?bio|\bcomenta\b|\bcoment[ae]\b|\bcomment\b|\bsegue\b|\bfollow\b|\bsiga\b|\bsalva\b|\bsave this\b/i;
export function claimFrom(text, maxSentences = 1) {
  const lines = String(text || '').split('\n').map((l) => l
    .replace(/#[\p{L}\p{N}_]+/gu, ' ').replace(/@[\w.]+/g, ' ')
    .replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu, ' ')
    .replace(/\p{Extended_Pictographic}|️|‍/gu, ' ')
    .replace(/(\s*[.•··*_-]){2,}/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => /[\p{L}\p{N}]{2}/u.test(l));
  const sentences = lines.join(' ').match(/[^.!?]+[.!?]*/g) ?? [];
  return sentences.map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]{2}/u.test(s) && !CTA.test(s)).slice(0, maxSentences).join(' ');
}

// Run the CLI only when executed directly, so claimFrom can be imported by tests.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) cli(HELP, {
  strings: ['slug', 'root', 'lang', 'model', 'every', 'index'], bools: ['no-index'],
  defaults: { root: 'references/reels', lang: 'auto', every: '2', model: join(homedir(), '.cache/whisper/ggml-large-v3-turbo-q5_0.bin') },
  positionals: 1,
}, ({ flags, pos }) => {
  const slug = flags.slug;
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) throw new UsageError('--slug required, must match ^[a-z0-9-]+$');
  let url;
  try { url = clean(pos[0]); } catch { throw new UsageError(`bad url: ${pos[0]}`); }
  if (!/^https?:/.test(url)) throw new UsageError('url must be http(s)');
  const every = Number(flags.every);
  if (!(every > 0)) throw new UsageError('--every must be > 0');

  const dir = resolve(flags.root, slug), framesDir = join(dir, 'frames');
  const existed = existsSync(dir);
  mkdirSync(dir, { recursive: true });
  // Re-runs start clean: stale frames, videos, info and transcripts from an earlier (or aborted) run are removed.
  rmSync(framesDir, { recursive: true, force: true });
  for (const f of readdirSync(dir)) if (/^video\.|\.info\.json$|^transcript\.txt$|^contact-sheet\.jpg$|\.tmp\.wav$/.test(f)) rmSync(join(dir, f), { force: true });
  mkdirSync(framesDir);

  // 1. download (original url incl. query is only passed to yt-dlp, never written)
  try {
    sh('yt-dlp', ['-q', '--no-warnings', '-o', join(dir, 'video.%(ext)s'), '--write-info-json', pos[0]]);
  } catch (e) {
    if (!existed) rmSync(dir, { recursive: true, force: true });
    throw e;
  }
  const infoPath = readdirSync(dir).find((f) => f.endsWith('.info.json'));
  const info = infoPath ? JSON.parse(readFileSync(join(dir, infoPath), 'utf8')) : {};
  const video = readdirSync(dir).find((f) => /^video\.(mp4|mkv|webm|mov)$/.test(f));
  if (!video) throw new Error('download produced no video file');
  const uploader = info.uploader || info.channel || info.uploader_id || 'unknown';
  const desc = (info.description || '').replace(/\s*\n\s*/g, '\n').trim();
  writeFileSync(join(dir, 'caption.txt'), `${clean(info.webpage_url || url)}\n${uploader}\n\n${desc}\n`);
  if (infoPath) rmSync(join(dir, infoPath));
  const vpath = join(dir, video);

  // 2. transcript
  let model = flags.model;
  if (!existsSync(model)) model = join(homedir(), '.cache/whisper-cpp/ggml-small.bin');
  if (!existsSync(model)) console.error('WARN: no whisper model found, transcript skipped');
  else {
    const wav = join(dir, 'a.tmp.wav');
    try {
      sh('ffmpeg', ['-y', '-v', 'error', '-i', vpath, '-vn', '-ar', '16000', '-ac', '1', wav]);
      const r = sh('whisper-cli', ['-m', model, '-l', flags.lang, '-nt', '-f', wav]);
      writeFileSync(join(dir, 'transcript.txt'), r.stdout.trim() + '\n');
    } catch (e) {
      console.error(`WARN: transcript failed: ${e.message}`);
    } finally { rmSync(wav, { force: true }); }
  }

  // 3. frames + contact sheet
  sh('ffmpeg', ['-y', '-v', 'error', '-i', vpath, '-vf', `fps=1/${every},scale=540:-1`, '-q:v', '3', join(framesDir, 'tmp%04d.jpg')]);
  const tmp = readdirSync(framesDir).filter((f) => /^tmp\d+\.jpg$/.test(f)).sort();
  tmp.forEach((f, i) => renameSync(join(framesDir, f), join(framesDir, `t${(i * every).toFixed(2).padStart(6, '0')}s.jpg`)));
  const cols = 6, rows = Math.max(1, Math.ceil(tmp.length / cols));
  sh('ffmpeg', ['-y', '-v', 'error', '-i', vpath, '-vf', `fps=1/${every},scale=240:-1,tile=${cols}x${rows}`, '-frames:v', '1', '-q:v', '3', join(dir, 'contact-sheet.jpg')]);
  const duration = parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', vpath]).stdout);

  // 4. index
  let indexed = 'skipped (--no-index)';
  if (!flags['no-index']) {
    const idx = resolve(flags.index ?? join(flags.root, 'INDEX.md'));
    const txt = existsSync(idx) ? readFileSync(idx, 'utf8') : '';
    if (new RegExp(`^### ${slug} `, 'm').test(txt)) indexed = `slug already in ${idx}, skipped`;
    else {
      let claim = claimFrom(desc);
      if (claim.length < 40 && existsSync(join(dir, 'transcript.txt')))
        claim = claimFrom(readFileSync(join(dir, 'transcript.txt'), 'utf8').replace(/\s*\n\s*/g, ' '), 2) || claim;
      claim = claim.slice(0, 200) || '_no caption_';
      let add = '';
      if (!/^## Pending critique/m.test(txt)) add += `${txt && !txt.endsWith('\n') ? '\n' : ''}${txt ? '\n' : ''}## Pending critique\n\n`;
      else if (!txt.endsWith('\n')) add += '\n';
      add += `### ${slug} — ${uploader} (${url.replace(/^https?:\/\/(www\.)?/, '')})\n- Claim: ${claim}\n- Right: _to fill_\n- Wrong or risky: _to fill_\n- Already covered in: _to fill_\n- Testable rule → file: _to fill_\n\n`;
      appendFileSync(idx, add);
      indexed = `stub appended to ${idx}`;
    }
  }

  console.log(`dir:        ${dir}\nvideo:      ${vpath}\ncaption:    ${join(dir, 'caption.txt')}\ntranscript: ${existsSync(join(dir, 'transcript.txt')) ? join(dir, 'transcript.txt') : '(none)'}\nframes:     ${tmp.length} in ${framesDir}\nsheet:      ${join(dir, 'contact-sheet.jpg')}\nduration:   ${Number.isFinite(duration) ? duration.toFixed(1) + 's' : 'unknown'}\nindex:      ${indexed}`);
  console.log('\nReminder: critique with the reference-critic workflow before adding rules; never take reels as truth.');
});
