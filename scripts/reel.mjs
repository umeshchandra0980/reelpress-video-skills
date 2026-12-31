#!/usr/bin/env node
/**
 * ReelPress Unified CLI — ONE simple, unbreakable command for the whole toolkit.
 *
 * Modes:
 *   node scripts/reel.mjs --mode check
 *   node scripts/reel.mjs --mode drift    --input clip.mp4 --out out.mp4 [--title "NIGHT."] [--aspect 9:16|16:9] [--qa]
 *   node scripts/reel.mjs --mode hero     --input clip.mp4 --out out.mp4 [--preset doomsday-emerald] [--title "RISE."] [--qa]
 *   node scripts/reel.mjs --mode captions --input clip.mp4 --out out.mp4 [--grade clean-natural] [--aspect 9:16] [--qa]
 *   node scripts/reel.mjs --mode grade    --input clip.mp4 --out out.mp4 [--grade clean-natural] [--lift 0] [--aspect 9:16] [--qa]
 *   node scripts/reel.mjs --mode montage  --plan plan.json --out out.mp4 [--qa]
 *   node scripts/reel.mjs --mode moments  --input long.mp4 --out-dir out_dir [--mood hype|emotional] [--top 6] [--clip-dur 18]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const FFMPEG = process.env.FFMPEG_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe' : 'ffmpeg');
const FFPROBE = process.env.FFPROBE_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe' : 'ffprobe');
const SKILLS_DIR = process.env.REEL_SKILLS_DIR || (existsSync('D:/reel-skills/skills') ? 'D:/reel-skills/skills' : join(REPO_ROOT, 'external-skills'));
const REELS_SFX_DIR = process.env.REELS_SFX_DIR || 'D:/reel-skills/sfx-reels';

const COMPANIONS = [
  'video-shotcraft', 'cinetic', 'explainer-video', 'stickman-video-director',
  'archify', 'ghost-editor', 'video-remake', 'easyedit',
  'GenMotion', 'MotionClone', 'rea-video', 'cinecode',
];

const args = process.argv.slice(2);
const getArg = (f, d = '') => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const mode = getArg('--mode', 'check').toLowerCase();
const qa = args.includes('--qa');

function runCheck() {
  const ok = (lbl, good, detail = '') => console.log(`${good ? '[OK]  ' : '[MISS]'} ${lbl.padEnd(28)} ${detail}`);
  ok('Node.js', Number(process.versions.node.split('.')[0]) >= 18, `v${process.versions.node}`);
  const ff = spawnSync(FFMPEG, ['-version'], { encoding: 'utf8' });
  ok('FFmpeg', ff.status === 0, ff.status === 0 ? FFMPEG : 'Install FFmpeg or set FFMPEG_PATH');
  const fp = spawnSync(FFPROBE, ['-version'], { encoding: 'utf8' });
  ok('FFprobe', fp.status === 0, fp.status === 0 ? FFPROBE : 'Install FFprobe or set FFPROBE_PATH');
  const py = spawnSync('python', ['-c', 'import PIL, numpy; print("PIL+numpy ok")'], { encoding: 'utf8' });
  ok('Python PIL + NumPy', py.status === 0, (py.stdout || '').trim() || 'pip install pillow numpy');
  const fw = spawnSync('python', ['-c', 'import faster_whisper; print("faster-whisper ok")'], { encoding: 'utf8' });
  ok('faster-whisper (optional)', fw.status === 0, fw.status === 0 ? 'installed' : 'optional (captions mode)');

  const cc0Count = existsSync(join(REPO_ROOT, 'sfx')) ? readdirSync(join(REPO_ROOT, 'sfx')).filter((f) => f.endsWith('.wav')).length : 0;
  ok('CC0 SFX (repo sfx/)', cc0Count >= 6, `${cc0Count} wav files`);
  const reelsCount = existsSync(REELS_SFX_DIR) ? readdirSync(REELS_SFX_DIR).filter((f) => f.endsWith('.mp3')).length : 0;
  ok('Reels Choir/Impact SFX', reelsCount > 0, reelsCount > 0 ? `${reelsCount} mp3 files at ${REELS_SFX_DIR}` : 'optional local pack');

  let found = 0;
  console.log(`\nCompanion skills (${SKILLS_DIR}):`);
  for (const name of COMPANIONS) {
    const present = existsSync(join(SKILLS_DIR, name));
    if (present) found++;
    console.log(`  ${present ? '✓' : '·'} ${name}`);
  }
  console.log(`\nSummary: ${found}/${COMPANIONS.length} companion repos present.`);
  console.log('Core scripts: auto-plan.mjs, hero-montage.mjs, auto-edit.mjs, worker.mjs, reel.mjs');
}

function runOrDie(scriptName, scriptArgs) {
  const scriptPath = join(__dirname, scriptName);
  const r = spawnSync(process.execPath, [scriptPath, ...scriptArgs], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status || 1);
}

if (mode === 'check' || mode === 'doctor') {
  runCheck();
  process.exit(0);
}

if (mode === 'moments') {
  const inLong = resolve(getArg('--input', ''));
  const dirOut = resolve(getArg('--out-dir', ''));
  if (!inLong || !existsSync(inLong) || !dirOut) {
    console.error('Usage: node scripts/reel.mjs --mode moments --input long.mp4 --out-dir <dir> [--mood hype|emotional] [--top 6] [--clip-dur 18]');
    process.exit(1);
  }
  runOrDie('find-moments.mjs', ['--input', inLong, '--out-dir', dirOut, '--mood', getArg('--mood', 'hype'), '--top', getArg('--top', '6'), '--clip-dur', getArg('--clip-dur', '18')]);
  process.exit(0);
}

const outFile = resolve(getArg('--out', ''));
if (!outFile) {
  console.error('Usage: node scripts/reel.mjs --mode <check|drift|hero|captions|grade|montage> --input raw.mp4 --out out.mp4 [--preset ...] [--title "..."] [--aspect 9:16|16:9] [--qa]');
  process.exit(1);
}

if (mode === 'montage') {
  const planFile = resolve(getArg('--plan', ''));
  if (!planFile || !existsSync(planFile)) { console.error('Missing --plan <file.json>'); process.exit(1); }
  runOrDie('hero-montage.mjs', ['--plan', planFile, '--out', outFile, ...(qa ? ['--qa'] : [])]);
  process.exit(0);
}

const inFile = resolve(getArg('--input', ''));
if (!inFile || !existsSync(inFile)) {
  console.error(`Input video not found: ${inFile || '(missing --input)'}`);
  process.exit(1);
}

if (mode === 'drift' || mode === 'hero') {
  const preset = mode === 'drift' ? 'midnight-drift' : getArg('--preset', 'doomsday-emerald');
  const aspect = getArg('--aspect', mode === 'drift' ? '9:16' : '16:9');
  const fps = getArg('--fps', '30');
  const title = getArg('--title', '');
  const bgm = getArg('--bgm', '');
  const dur = getArg('--target-dur', '18');
  const planFile = join(process.env.WORKER_TMP_DIR || tmpdir(), `reel_plan_${Date.now().toString(36)}.json`);
  try {
    const pArgs = ['--input', inFile, '--out', planFile, '--preset', preset, '--aspect', aspect, '--fps', fps, '--target-dur', dur];
    if (title) pArgs.push('--title', title);
    if (bgm && existsSync(bgm)) pArgs.push('--bgm', bgm);
    runOrDie('auto-plan.mjs', pArgs);
    runOrDie('hero-montage.mjs', ['--plan', planFile, '--out', outFile, ...(qa ? ['--qa'] : [])]);
  } finally {
    rmSync(planFile, { force: true });
  }
} else if (mode === 'captions' || mode === 'grade') {
  const grade = getArg('--grade', 'clean-natural');
  const lift = getArg('--lift', '0');
  const aspect = getArg('--aspect', '9:16');
  const fps = getArg('--fps', '30');
  const aArgs = ['--input', inFile, '--out', outFile, '--grade', grade, '--lift', lift, '--aspect', aspect, '--fps', fps];
  if (mode === 'captions') aArgs.push('--captions');
  if (qa) aArgs.push('--qa');
  runOrDie('auto-edit.mjs', aArgs);
} else {
  console.error(`Unknown --mode "${mode}". Use: check | drift | hero | captions | grade | montage`);
  process.exit(1);
}

if (!existsSync(outFile) || statSync(outFile).size < 1024) {
  console.error('Output integrity check failed (empty file).');
  process.exit(1);
}
console.log(`[REEL] OK -> ${outFile} (${(statSync(outFile).size / (1024 * 1024)).toFixed(2)} MB)`);
