#!/usr/bin/env node
/**
 * ReelPress Hero Fan-Edit Engine (zero npm dependencies, Node 18+)
 * Implements real beat-peak detection, decaying impact camera shakes, 2-frame exposure flash,
 * unified cinema CC (Doomsday Emerald / Cosmic Gold / Noir Vigilante / Velocity Action),
 * subtle film grain, vignette, non-destructive vertical framing, 2.39:1 scope bars,
 * layered CC0 SFX (sting -> riser -> sub-boom), -14 LUFS audio mastering, and 2x2 QA strip.
 *
 * Usage:
 *   node scripts/hero-fan-edit.mjs --input raw.mp4 --out out.mp4 [--preset doomsday-emerald]
 *     [--aspect 16:9|9:16|1:1] [--fps 60|30] [--duration 18] [--start 0] [--scope|--no-scope]
 *     [--sfx] [--no-shake] [--no-flash] [--qa]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PRESETS_FILE = resolve(__dirname, '../skills/hero-fan-edit/presets.json');
const PRESETS = JSON.parse(readFileSync(PRESETS_FILE, 'utf8')).presets;
const SFX_DIR = resolve(__dirname, '../sfx');

const FFMPEG = process.env.FFMPEG_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe' : 'ffmpeg');
const FFPROBE = process.env.FFPROBE_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe' : 'ffprobe');

const args = process.argv.slice(2);
const getArg = (flag, def = '') => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

let job = {};
if (process.env.RP_JOB_JSON && existsSync(process.env.RP_JOB_JSON)) {
  try { job = JSON.parse(readFileSync(process.env.RP_JOB_JSON, 'utf8')); } catch {}
}

const inputPath = resolve(getArg('--input', process.env.RP_INPUT || ''));
const outputPath = resolve(getArg('--out', process.env.RP_OUTPUT || ''));
const presetId = getArg('--preset', 'doomsday-emerald');
const preset = PRESETS[presetId] || PRESETS['doomsday-emerald'];
const aspectArg = getArg('--aspect', job.aspect || '');
const startSec = Math.max(0, Number(getArg('--start', '0')) || 0);
const maxDurArg = Number(getArg('--duration', '0')) || 0;
const wantSfx = args.includes('--sfx');
const wantShake = !args.includes('--no-shake');
const wantFlash = !args.includes('--no-flash');
const wantQa = args.includes('--qa');
const scopeOverride = args.includes('--scope') ? true : args.includes('--no-scope') ? false : null;

if (!inputPath || !existsSync(inputPath) || !outputPath) {
  console.error(`Usage: node scripts/hero-fan-edit.mjs --input raw.mp4 --out out.mp4 [--preset ${Object.keys(PRESETS).join('|')}] [--aspect 16:9|9:16|1:1] [--start 0] [--duration 18] [--scope|--no-scope] [--sfx] [--qa]`);
  process.exit(1);
}

function probe(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,r_frame_rate', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout || '{}');
  const v = (j.streams || []).find((s) => s.codec_type === 'video') || {};
  const hasAudio = (j.streams || []).some((s) => s.codec_type === 'audio');
  const rateParts = String(v.r_frame_rate || '30/1').split('/').map(Number);
  const fps = rateParts.length === 2 && rateParts[1] ? rateParts[0] / rateParts[1] : 30;
  return { width: Number(v.width || 1920), height: Number(v.height || 1080), duration: Number(j.format?.duration || 0), fps, hasAudio };
}

function resolveTargetDims(info, aspect) {
  if (aspect.includes('9:16')) return [1080, 1920];
  if (aspect.includes('1:1')) return [1080, 1080];
  if (aspect.includes('16:9')) return [1920, 1080];
  // Match input orientation naturally if --aspect omitted
  return info.height > info.width ? [1080, 1920] : [1920, 1080];
}

function detectBeatPeaks(file, start, dur) {
  const ffArgs = ['-hide_banner', '-loglevel', 'error'];
  if (start > 0) ffArgs.push('-ss', String(start));
  ffArgs.push('-i', file);
  if (dur > 0) ffArgs.push('-t', String(dur));
  ffArgs.push('-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-');

  const pcm = spawnSync(FFMPEG, ffArgs, { maxBuffer: 64 * 1024 * 1024 });
  if (pcm.status !== 0 || !pcm.stdout?.length) return [];
  const samples = new Int16Array(pcm.stdout.buffer, pcm.stdout.byteOffset, Math.floor(pcm.stdout.byteLength / 2));
  const win = 800; // 0.1s window
  const rms = [];
  for (let i = 0; i + win <= samples.length; i += win) {
    let sum = 0;
    for (let j = 0; j < win; j++) sum += samples[i + j] * samples[i + j];
    rms.push(Math.sqrt(sum / win));
  }
  if (rms.length < 10) return [];
  const mean = rms.reduce((a, b) => a + b, 0) / rms.length;
  const maxRms = Math.max(...rms);
  const candidates = [];
  for (let i = 2; i < rms.length - 2; i++) {
    const t = i * 0.1;
    if (t < 1.2 || t > dur - 0.9) continue;
    // Detect rising local transient (contrast against previous 0.3s)
    const prevAvg = (rms[i - 1] + rms[i - 2]) / 2;
    const score = rms[i] * 0.7 + Math.max(0, rms[i] - prevAvg) * 1.1;
    if (rms[i] >= mean * 0.95 && rms[i] >= rms[i - 1] && rms[i] >= rms[i + 1]) {
      candidates.push({ t: Number(t.toFixed(2)), score });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const picked = [];
  for (const c of candidates) {
    if (picked.length >= 6) break;
    if (picked.every((p) => Math.abs(p - c.t) >= 2.1)) picked.push(c.t);
  }
  // Fallback if clip is very steady/flat audio
  if (!picked.length && maxRms > 0 && dur > 5) {
    picked.push(Number((dur * 0.30).toFixed(2)), Number((dur * 0.62).toFixed(2)));
  }
  return picked.sort((a, b) => a - b);
}

function buildDecayExpr(peaks, dur, decay, amp, freq, isCos = false) {
  if (!peaks.length) return '0';
  const fn = isCos ? 'cos' : 'sin';
  return peaks
    .map((t0) => {
      const t1 = (t0 + dur).toFixed(2);
      return `between(t\\,${t0}\\,${t1})*exp(-(t-${t0})*${decay})*${fn}((t-${t0})*${freq})*${amp}`;
    })
    .join('+');
}

function buildFlashExpr(peaks, dur, peak) {
  if (!peaks.length) return '0';
  return peaks
    .map((t0) => {
      const t1 = (t0 + dur).toFixed(2);
      return `between(t\\,${t0}\\,${t1})*(1-(t-${t0})/${dur})*${peak}`;
    })
    .join('+');
}

const info = probe(inputPath);
const clipDur = maxDurArg > 0 ? Math.min(maxDurArg, Math.max(1, info.duration - startSec)) : Math.max(1, info.duration - startSec);
const [w, h] = resolveTargetDims(info, aspectArg);
const outFps = String(getArg('--fps', job.fps || (info.fps >= 50 ? '60' : '30'))).includes('60') ? 60 : 30;
const inAspect = info.width / info.height;
const outAspect = w / h;
const isWideToVert = h >= w && inAspect > outAspect * 1.25;
const useScope = scopeOverride !== null ? scopeOverride : (preset.scopeBarsDefault && w > h);

const outParent = resolve(outputPath, '..');
if (!existsSync(outParent)) mkdirSync(outParent, { recursive: true });

const peaks = info.hasAudio ? detectBeatPeaks(inputPath, startSec, clipDur) : [];
console.log(`[FAN-EDIT] preset=${presetId} | ${info.width}x${info.height} -> ${w}x${h}@${outFps}fps | ${clipDur.toFixed(2)}s | wideToVert=${isWideToVert} | scope=${useScope} | peaks=[${peaks.join(', ')}]`);

// Video filtergraph
const padW = Math.ceil((w * 1.06) / 2) * 2;
const padH = Math.ceil((h * 1.06) / 2) * 2;
const shakeStage = wantShake && peaks.length
  ? `,scale=${padW}:${padH},crop=${w}:${h}:x='(${padW - w})/2+${buildDecayExpr(peaks, preset.shakeDuration, preset.shakeDecay, preset.shakeAmp, 78, false)}':y='(${padH - h})/2+${buildDecayExpr(peaks, preset.shakeDuration, preset.shakeDecay, Math.round(preset.shakeAmp * 0.72), 61, true)}'`
  : '';
const flashStage = wantFlash && peaks.length
  ? `,eq=brightness='${buildFlashExpr(peaks, preset.flashDuration, preset.flashPeak)}':eval=frame`
  : '';
const grainStage = preset.grain > 0 ? `,noise=alls=${preset.grain}:allf=t` : '';
const vigStage = preset.vignette ? `,vignette=${preset.vignette}` : '';
const barH = Math.round((h - w / 2.39) / 2);
const scopeStage = useScope && barH > 20
  ? `,drawbox=x=0:y=0:w=iw:h=${barH}:color=black:t=fill,drawbox=x=0:y=ih-${barH}:w=iw:h=${barH}:color=black:t=fill`
  : '';

let vFilter = '';
if (isWideToVert) {
  vFilter = `[0:v]split=2[bg][fg];`
    + `[bg]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=10:2,scale=${w}:${h}:flags=bilinear,eq=brightness=-0.20:saturation=0.45[bg2];`
    + `[fg]${preset.cc}${vigStage}${grainStage}${flashStage},scale=${w}:${h}:force_original_aspect_ratio=decrease[fg2];`
    + `[bg2][fg2]overlay=(W-w)/2:(H-h)/2${shakeStage},format=yuv420p[vout]`;
} else {
  vFilter = `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},${preset.cc}${vigStage}${grainStage}${flashStage}${shakeStage}${scopeStage},format=yuv420p[vout]`;
}

// Inputs & optional CC0 SFX layering
const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error'];
if (startSec > 0) ffArgs.push('-ss', String(startSec));
ffArgs.push('-i', inputPath);

const audioFilters = [];
const mixLabels = [];
let nextIdx = 1;

if (info.hasAudio) {
  audioFilters.push(`[0:a]aresample=48000,atrim=0:${clipDur.toFixed(3)},asetpts=PTS-STARTPTS,volume=${wantSfx ? '0.88' : '1.0'}[base]`);
  mixLabels.push('[base]');
}

if (wantSfx) {
  const introPath = join(SFX_DIR, preset.introSfx);
  if (existsSync(introPath)) {
    ffArgs.push('-i', introPath);
    audioFilters.push(`[${nextIdx}:a]aresample=48000,volume=0.34,adelay=0|0[s${nextIdx}]`);
    mixLabels.push(`[s${nextIdx}]`);
    nextIdx++;
  }
  const hitPath = join(SFX_DIR, preset.hitSfx);
  if (existsSync(hitPath)) {
    for (const p of peaks) {
      const ms = Math.max(0, Math.round(p * 1000));
      ffArgs.push('-i', hitPath);
      audioFilters.push(`[${nextIdx}:a]aresample=48000,volume=0.42,adelay=${ms}|${ms}[s${nextIdx}]`);
      mixLabels.push(`[s${nextIdx}]`);
      nextIdx++;
    }
  }
  const riserPath = join(SFX_DIR, preset.riserSfx);
  if (existsSync(riserPath) && peaks.length) {
    // Place one subtle riser ~1.4s before the first major impact
    const rms = Math.max(0, Math.round((peaks[0] - 1.35) * 1000));
    if (rms > 200) {
      ffArgs.push('-i', riserPath);
      audioFilters.push(`[${nextIdx}:a]aresample=48000,volume=0.30,adelay=${rms}|${rms}[s${nextIdx}]`);
      mixLabels.push(`[s${nextIdx}]`);
      nextIdx++;
    }
  }
}

let fullFilter = vFilter;
if (mixLabels.length) {
  const amix = mixLabels.length === 1
    ? `${mixLabels[0]}loudnorm=I=-14:TP=-1.0:LRA=11[aout]`
    : `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:normalize=0,atrim=0:${clipDur.toFixed(3)},loudnorm=I=-14:TP=-1.0:LRA=11[aout]`;
  fullFilter = `${vFilter};${audioFilters.join(';')};${amix}`;
}

ffArgs.push('-t', clipDur.toFixed(3), '-filter_complex', fullFilter, '-map', '[vout]');
if (mixLabels.length) {
  ffArgs.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
} else {
  ffArgs.push('-an');
}
ffArgs.push('-r', String(outFps), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', outputPath);

const r = spawnSync(FFMPEG, ffArgs, { encoding: 'utf8' });
if (r.status !== 0) {
  console.error('[FAN-EDIT] FFmpeg failed:\n', (r.stderr || '').trim());
  process.exit(r.status || 1);
}

const outInfo = probe(outputPath);
const mb = (statSync(outputPath).size / (1024 * 1024)).toFixed(2);
console.log(`[FAN-EDIT] DONE -> ${outputPath} (${mb} MB · ${outInfo.width}x${outInfo.height} · ${outInfo.duration.toFixed(2)}s)`);

if (wantQa) {
  const hitT = peaks[0] || clipDur * 0.4;
  const tOrig = Math.max(0.4, Math.min(clipDur - 0.5, hitT)).toFixed(2);
  const tPre = Math.max(0.2, hitT - 0.6).toFixed(2);
  const tFlash = Math.min(clipDur - 0.2, hitT + 0.02).toFixed(2);
  const tLate = Math.max(0.5, clipDur * 0.80).toFixed(2);
  const qaPath = outputPath.replace(/\.mp4$/i, '-qa.jpg');
  spawnSync(FFMPEG, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-ss', (startSec + Number(tOrig)).toFixed(2), '-i', inputPath,
    '-ss', tPre, '-i', outputPath,
    '-ss', tFlash, '-i', outputPath,
    '-ss', tLate, '-i', outputPath,
    '-filter_complex',
    '[0:v]scale=960:540:force_original_aspect_ratio=decrease,pad=960:540:(ow-iw)/2:(oh-ih)/2:black[a];'
    + '[1:v]scale=960:540:force_original_aspect_ratio=decrease,pad=960:540:(ow-iw)/2:(oh-ih)/2:black[b];'
    + '[2:v]scale=960:540:force_original_aspect_ratio=decrease,pad=960:540:(ow-iw)/2:(oh-ih)/2:black[c];'
    + '[3:v]scale=960:540:force_original_aspect_ratio=decrease,pad=960:540:(ow-iw)/2:(oh-ih)/2:black[d];'
    + '[a][b][c][d]xstack=inputs=4:layout=0_0|960_0|0_540|960_540[o]',
    '-map', '[o]', '-frames:v', '1', qaPath,
  ]);
  console.log(`[FAN-EDIT] QA -> ${qaPath} (TL=orig, TR=pre-hit, BL=on-hit flash+shake, BR=late grade)`);
}
