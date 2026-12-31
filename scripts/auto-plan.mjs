#!/usr/bin/env node
/**
 * ReelPress Auto-Planner — turns ANY single uploaded video (no hand-written timestamps!)
 * into a multi-shot beat-locked montage-plan.json ready for scripts/hero-montage.mjs.
 *
 * Usage:
 *   node scripts/auto-plan.mjs --input raw.mp4 --out plan.json
 *     [--preset doomsday-emerald] [--title "RISE."] [--subtitle "AUTO-CUT TRAILER"]
 *     [--aspect 16:9|9:16|1:1] [--fps 30] [--target-dur 18] [--bgm track.mp3]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, extname, resolve } from 'node:path';

const FFMPEG = process.env.FFMPEG_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe' : 'ffmpeg');
const FFPROBE = process.env.FFPROBE_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe' : 'ffprobe');

const args = process.argv.slice(2);
const getArg = (f, d = '') => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };

const inputPath = resolve(getArg('--input', process.env.RP_INPUT || ''));
const outPath = resolve(getArg('--out', ''));
const preset = getArg('--preset', 'doomsday-emerald');
const aspect = getArg('--aspect', '16:9');
const fps = String(getArg('--fps', '30')).includes('60') ? 60 : 30;
const targetDur = Math.max(10, Math.min(35, Number(getArg('--target-dur', '18')) || 18));
const bgmPath = getArg('--bgm', process.env.RP_BGM || '');

if (!inputPath || !existsSync(inputPath) || !outPath) {
  console.error('Usage: node scripts/auto-plan.mjs --input raw.mp4 --out plan.json [--preset doomsday-emerald] [--title "RISE."] [--aspect 16:9|9:16] [--fps 30] [--target-dur 18] [--bgm track.mp3]');
  process.exit(1);
}

function cleanTitle(raw) {
  const s = String(raw || '').trim();
  if (s) return s.toUpperCase().slice(0, 18);
  const stem = basename(inputPath, extname(inputPath))
    .replace(/[-_]+/g, ' ')
    .replace(/\b(45mb|1080p|720p|4k|60fps|30fps|final|raw|clip|video|rp [a-z0-9]+)\b/gi, '')
    .trim();
  return (stem || 'UNLEASHED').toUpperCase().slice(0, 14) + '.';
}

const ACCENTS = {
  'doomsday-emerald': '#1DB954',
  'cosmic-gold': '#F59E0B',
  'noir-vigilante': '#E5E7EB',
  'velocity-action': '#EF4444',
  'midnight-drift': '#FF2E43',
};

function probe(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout || '{}');
  const v = (j.streams || []).find((s) => s.codec_type === 'video') || {};
  return { width: Number(v.width || 1920), height: Number(v.height || 1080), duration: Number(j.format?.duration || 0) };
}

function detectSceneStarts(file, duration) {
  const r = spawnSync(
    FFMPEG,
    ['-hide_banner', '-i', file, '-filter:v', "select='gt(scene,0.26)',showinfo", '-f', 'null', process.platform === 'win32' ? 'NUL' : '/dev/null'],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
  );
  const out = `${r.stdout || ''}\n${r.stderr || ''}`;
  const cuts = [0];
  for (const m of out.matchAll(/pts_time:([0-9.]+)/g)) {
    const t = Number(m[1]);
    if (t > 0.6 && t < duration - 0.8 && t - cuts[cuts.length - 1] >= 1.1) {
      cuts.push(Number(t.toFixed(2)));
    }
  }
  return cuts;
}

function buildSegments(file, duration) {
  const cuts = detectSceneStarts(file, duration);
  const segs = [];
  for (let i = 0; i < cuts.length; i++) {
    const s = cuts[i];
    const e = i + 1 < cuts.length ? cuts[i + 1] : duration;
    if (e - s >= 1.0) segs.push({ start: Number((s + 0.12).toFixed(2)), avail: Number((e - s - 0.22).toFixed(2)) });
  }
  // If single continuous shot or too few cuts, sample evenly spaced distinct windows across the clip
  if (segs.length < 8) {
    segs.length = 0;
    const count = Math.min(12, Math.max(6, Math.floor(duration / 1.4)));
    const step = Math.max(1.0, (duration - 1.5) / count);
    for (let i = 0; i < count; i++) {
      segs.push({ start: Number((0.2 + i * step).toFixed(2)), avail: Number(Math.max(1.0, Math.min(2.6, step)).toFixed(2)) });
    }
  }
  return segs;
}

const info = probe(inputPath);
if (info.duration < 2) {
  console.error('[AUTO-PLAN] Clip too short (<2s).');
  process.exit(1);
}

const W = aspect.includes('9:16') ? 1080 : aspect.includes('1:1') ? 1080 : 1920;
const H = aspect.includes('9:16') ? 1920 : aspect.includes('1:1') ? 1080 : 1080;
const segs = buildSegments(inputPath, info.duration);

// Build dramatic 3-act trailer structure: Build (4) -> Silence (1) -> Drop Montage (6-8) -> Title (1)
const openerCount = Math.min(4, Math.max(2, Math.floor(segs.length * 0.35)));
const bodyBudget = Math.max(5.5, targetDur - 7.8);
const actionCount = Math.min(8, Math.max(4, segs.length - openerCount));

// Pick evenly distributed indices across segs so consecutive shots feel visually distinct
function pickSpread(pool, n) {
  if (pool.length <= n) return pool;
  const out = [];
  for (let i = 0; i < n; i++) out.push(pool[Math.floor((i * (pool.length - 1)) / Math.max(1, n - 1))]);
  return out;
}

const openPool = pickSpread(segs.slice(0, Math.ceil(segs.length * 0.50)), openerCount);
const usedStarts = new Set(openPool.map((x) => x.start));
const unused = segs.filter((x) => !usedStarts.has(x.start));
const actionSource = unused.length >= actionCount ? unused : segs;
const actionPool = pickSpread(actionSource, Math.min(actionCount, actionSource.length));

const shots = [];
let t = 0;

const openDurs = [1.55, 1.15, 0.90, 0.78];
openPool.forEach((sg, i) => {
  const dur = Math.min(openDurs[i] || 0.9, Math.max(0.65, sg.avail));
  shots.push({
    label: `Build ${i + 1}`,
    file: inputPath.replace(/\\/g, '/'),
    start: sg.start,
    dur: Number(dur.toFixed(2)),
    speed: i === 0 ? 0.82 : i === openPool.length - 1 ? 1.25 : 0.92,
    ...(i === 0 ? { zoom: 0.04, fadeIn: 0.28 } : {}),
    ...(i === openPool.length - 1 ? { flash: true, flashPeak: 0.16, shake: true, shakeAmp: 14 } : {}),
  });
  t += dur;
});

const silenceDur = 0.35;
shots.push({ label: 'Silence cut', type: 'black', dur: silenceDur });
const dropAt = Number((t + silenceDur).toFixed(2));
t = dropAt;

function detectBgmBeats(file, startSec = 0, maxDur = 25) {
  const pcm = spawnSync(
    FFMPEG,
    ['-hide_banner', '-loglevel', 'error', '-ss', String(startSec), '-i', file, '-t', String(maxDur), '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'],
    { maxBuffer: 32 * 1024 * 1024 }
  );
  if (pcm.status !== 0 || !pcm.stdout?.length) return [];
  const s = new Int16Array(pcm.stdout.buffer, pcm.stdout.byteOffset, Math.floor(pcm.stdout.byteLength / 2));
  const win = 400; // 0.05s window for tight beat snapping
  const rms = [];
  for (let i = 0; i + win <= s.length; i += win) {
    let sum = 0;
    for (let j = 0; j < win; j++) sum += s[i + j] * s[i + j];
    rms.push(Math.sqrt(sum / win));
  }
  if (rms.length < 10) return [];
  const avg = rms.reduce((a, b) => a + b, 0) / rms.length;
  const beats = [];
  for (let i = 2; i < rms.length - 2; i++) {
    const t = i * 0.05;
    if (rms[i] > avg * 1.18 && rms[i] >= rms[i - 1] && rms[i] >= rms[i + 1]) {
      if (!beats.length || t - beats[beats.length - 1] >= 0.42) beats.push(Number(t.toFixed(2)));
    }
  }
  return beats;
}

const perAction = Math.max(0.65, Math.min(1.25, bodyBudget / actionPool.length));
let bgmDropSs = 0;
let bgmBeats = [];
if (bgmPath && existsSync(bgmPath)) {
  const bgmInfo = probe(resolve(bgmPath));
  bgmDropSs = bgmInfo.duration > 20 ? 8 : Math.min(2, Math.max(0, bgmInfo.duration * 0.15));
  bgmBeats = detectBgmBeats(resolve(bgmPath), bgmDropSs, bodyBudget + 4);
  if (bgmBeats.length) console.log(`[AUTO-PLAN] Synced to ${bgmBeats.length} real BGM beat onsets starting @ ${bgmDropSs.toFixed(1)}s`);
}

const actionAudioHits = [];
actionPool.forEach((sg, i) => {
  const isFirst = i === 0;
  const isLast = i === actionPool.length - 1;
  const speed = isLast ? 0.78 : i % 2 === 1 ? 1.22 : 0.95;
  const maxDur = Math.max(0.6, sg.avail / speed);
  let targetShotDur = isFirst || isLast ? perAction * 1.18 : perAction;
  // Snap cut durations straight onto real BGM beat intervals when available!
  if (bgmBeats.length > i + 1) {
    const beatGap = bgmBeats[i + 1] - bgmBeats[i];
    if (beatGap >= 0.45 && beatGap <= 1.8) targetShotDur = beatGap;
  }
  const dur = Number(Math.min(maxDur, targetShotDur).toFixed(2));
  shots.push({
    label: isFirst ? 'Drop impact' : isLast ? 'Climax' : `Cut ${i + 1}`,
    file: inputPath.replace(/\\/g, '/'),
    start: sg.start,
    dur,
    speed,
    shake: true,
    shakeAmp: isFirst || isLast ? 24 : i % 2 === 0 ? 20 : 14,
    flash: isFirst || isLast || i % 3 === 0,
    flashPeak: isFirst || isLast ? 0.22 : 0.16,
  });
  if (isFirst || (i > 0 && i % 2 === 0)) actionAudioHits.push(Number(t.toFixed(2)));
  t += dur;
});

const titleAt = Number(t.toFixed(2));
const title = cleanTitle(getArg('--title', ''));
const subtitle = getArg('--subtitle', 'AUTO-CUT BY REELPRESS');
shots.push({
  label: 'Title slam',
  type: 'title',
  dur: 2.80,
  title,
  subtitle: subtitle.toUpperCase(),
  accent: ACCENTS[preset] || '#1DB954',
  fadeOut: 0.95,
});

// Peak-aligned CC0 SFX offsets (measured from real waveforms — eliminates 0.56s late booms!)
//   cc0-deep-boom.wav: peak @ 0.56s -> trim ss=0.50 so explosion lands on the EXACT cut frame!
//   cc0-riser-short.wav: peak @ 2.06s -> end cleanly right at silenceStart!
//   cc0-whoosh-reverse.wav: peak @ 0.46s -> start 0.46s before the cut!
//   cc0-dark-sting.wav: peak @ 2.20s -> trim ss=1.90 for instant impact on title slam!
const silenceStart = Number((dropAt - silenceDur).toFixed(2));
const riserDur = Math.min(2.06, Math.max(0.6, silenceStart - 0.3));
const riserAt = Math.max(0, Number((silenceStart - riserDur).toFixed(2)));
const audio = [
  { file: 'sfx:cc0-dark-sting.wav', at: 0.0, dur: Math.min(2.6, silenceStart), vol: 0.38, fadeOut: 0.15 },
  { file: 'sfx:cc0-riser-short.wav', at: riserAt, ss: Math.max(0, Number((2.06 - riserDur).toFixed(2))), dur: riserDur, vol: 0.65, fadeOut: 0.04 },
  { file: 'sfx:cc0-deep-boom.wav', at: dropAt, ss: 0.50, dur: 1.95, vol: 1.00, fadeIn: 0.01 },
  ...actionAudioHits.slice(1).map((ht, i) => ({
    file: 'sfx:cc0-deep-boom.wav',
    at: ht,
    ss: 0.50,
    dur: 1.15,
    vol: i % 2 === 0 ? 0.68 : 0.55,
    fadeIn: 0.01,
    fadeOut: 0.15,
  })),
  { file: 'sfx:cc0-whoosh-reverse.wav', at: Math.max(0, Number((titleAt - 0.46).toFixed(2))), dur: 0.48, vol: 0.52 },
  { file: 'sfx:cc0-deep-boom.wav', at: titleAt, ss: 0.50, dur: 1.95, vol: 1.05, fadeIn: 0.01 },
  { file: 'sfx:cc0-dark-sting.wav', at: titleAt, ss: 1.85, dur: 0.84, vol: 0.62, fadeOut: 0.25 },
];

if (bgmPath && existsSync(bgmPath)) {
  audio.unshift(
    { file: resolve(bgmPath).replace(/\\/g, '/'), at: 0.0, dur: silenceStart, vol: 0.48, lowpass: 1400, fadeIn: 0.20, fadeOut: 0.08 },
    { file: resolve(bgmPath).replace(/\\/g, '/'), at: dropAt, ss: bgmDropSs, dur: Math.max(0.5, Number((titleAt - dropAt).toFixed(2))), vol: 0.78, fadeIn: 0.02, fadeOut: 0.15 }
  );
}

const silenceWindows = [{ start: silenceStart, end: dropAt }];
const plan = { preset, width: W, height: H, fps, scope: W > H, silenceWindows, shots, audio };
const outParent = resolve(outPath, '..');
if (!existsSync(outParent)) mkdirSync(outParent, { recursive: true });
writeFileSync(outPath, JSON.stringify(plan, null, 2), 'utf8');
console.log(`[AUTO-PLAN] ${segs.length} detected scenes -> ${shots.length} trailer shots (${(titleAt + 2.8).toFixed(2)}s, title="${title}", preset=${preset}) -> ${outPath}`);
