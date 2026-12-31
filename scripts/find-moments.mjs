#!/usr/bin/env node
/**
 * ReelPress Long-Video / 3-Hour Movie Moment Finder (zero npm deps, Node 18+)
 * Scans ANY long video (10 min -> 3 hrs) using lightweight 4kHz mono audio RMS analysis
 * (zero full-video re-encoding, tiny RAM!) to surface the top hype/gym OR emotional moments.
 *
 * Outputs:
 *   - moments.json  (ranked timestamps, durations, mood scores)
 *   - moments-grid.jpg (labeled thumbnail strip to pick which moment to turn into a Reel)
 *
 * Usage:
 *   node scripts/find-moments.mjs --input movie.mp4 --out-dir D:\reelpress-outputs\moments --mood hype|emotional [--top 6] [--clip-dur 18]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const FFMPEG = process.env.FFMPEG_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe' : 'ffmpeg');
const FFPROBE = process.env.FFPROBE_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe' : 'ffprobe');

const args = process.argv.slice(2);
const getArg = (f, d = '') => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const inputPath = resolve(getArg('--input', ''));
const outDir = resolve(getArg('--out-dir', ''));
const mood = getArg('--mood', 'hype').toLowerCase() === 'emotional' ? 'emotional' : 'hype';
const topN = Math.max(1, Math.min(12, Number(getArg('--top', '6')) || 6));
const clipDur = Math.max(8, Math.min(45, Number(getArg('--clip-dur', '18')) || 18));

if (!inputPath || !existsSync(inputPath) || !outDir) {
  console.error('Usage: node scripts/find-moments.mjs --input long.mp4 --out-dir <dir> [--mood hype|emotional] [--top 6] [--clip-dur 18]');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const durProbe = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', inputPath], { encoding: 'utf8' });
const totalDur = Number((durProbe.stdout || '').trim()) || 0;
if (totalDur < 5) {
  console.error('Could not read valid duration from input video.');
  process.exit(1);
}

console.log(`[MOMENTS] Scanning ${fmtTime(totalDur)} (${mood} mode) via lightweight 4kHz audio stream...`);
// Stream raw 4kHz mono 16-bit PCM into 1-second RMS buckets (3 hrs = only 86 MB raw pipe max, processed in ~10s!)
const pcm = spawnSync(
  FFMPEG,
  ['-hide_banner', '-loglevel', 'error', '-i', inputPath, '-vn', '-ac', '1', '-ar', '4000', '-f', 's16le', '-'],
  { maxBuffer: 128 * 1024 * 1024 }
);
if (pcm.status !== 0 || !pcm.stdout?.length) {
  console.error('Audio scan failed (does the video have an audio track?).');
  process.exit(1);
}

const samples = new Int16Array(pcm.stdout.buffer, pcm.stdout.byteOffset, Math.floor(pcm.stdout.byteLength / 2));
const sr = 4000;
const secRms = [];
for (let i = 0; i + sr <= samples.length; i += sr) {
  let sum = 0;
  for (let j = 0; j < sr; j++) sum += samples[i + j] * samples[i + j];
  secRms.push(Math.sqrt(sum / sr));
}
if (secRms.length < 4) {
  console.error('Audio track too short to rank moments.');
  process.exit(1);
}

const mean = secRms.reduce((a, b) => a + b, 0) / secRms.length;
const winSec = Math.min(clipDur, Math.max(4, Math.floor(secRms.length / 2)));
const candidates = [];
// Skip opening studio logos and end credits on long videos/movies (>= 3 min)
const scanStart = secRms.length >= 180 ? 30 : 0;
const scanEnd = secRms.length >= 180 ? Math.max(scanStart + winSec + 1, secRms.length - winSec - 60) : secRms.length - winSec;

for (let s = scanStart; s <= scanEnd; s++) {
  const slice = secRms.slice(s, s + winSec);
  const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
  const peak = Math.max(...slice);
  const firstHalf = slice.slice(0, Math.floor(slice.length / 2)).reduce((a, b) => a + b, 0) / Math.max(1, Math.floor(slice.length / 2));
  const secondHalf = slice.slice(Math.floor(slice.length / 2)).reduce((a, b) => a + b, 0) / Math.max(1, slice.length - Math.floor(slice.length / 2));
  const swell = secondHalf - firstHalf;

  let score = 0;
  if (mood === 'hype') {
    // High sustained energy + sharp peaks (gym PRs, fights, bass drops, action)
    score = avg * 0.55 + peak * 0.45 + Math.max(0, swell) * 0.35;
  } else {
    // Emotional arc: quiet/intimate start swelling gently into heartfelt chorus/dialogue peak (not flat silence or pure clipping)
    const closeness = 1.0 - Math.min(1.0, Math.abs(avg - mean * 0.72) / Math.max(1, mean));
    score = Math.max(0, swell) * 1.45 + closeness * mean * 0.65;
  }
  candidates.push({ start: s, end: s + winSec, score: Number(score.toFixed(1)), avg: Math.round(avg), peak: Math.round(peak) });
}

candidates.sort((a, b) => b.score - a.score);
const picked = [];
const minGap = Math.max(clipDur, Math.floor(totalDur / (topN * 2.2)));
for (const c of candidates) {
  if (picked.length >= topN) break;
  if (picked.every((p) => Math.abs(p.start - c.start) >= minGap)) {
    picked.push({
      rank: picked.length + 1,
      start: c.start,
      end: Math.min(Math.floor(totalDur), c.end),
      timecode: `${fmtTime(c.start)} -> ${fmtTime(Math.min(totalDur, c.end))}`,
      score: c.score,
      avg_rms: c.avg,
      peak_rms: c.peak,
      mood,
    });
  }
}

const jsonPath = join(outDir, 'moments.json');
writeFileSync(jsonPath, JSON.stringify({ input: inputPath, duration: totalDur, mood, clip_dur: clipDur, moments: picked }, null, 2), 'utf8');

// Extract 1 lightweight thumbnail per top moment & build a clean labeled contact sheet
const thumbs = [];
for (const m of picked) {
  const thumb = join(outDir, `m${String(m.rank).padStart(2, '0')}.jpg`);
  const mid = m.start + Math.min(3, (m.end - m.start) * 0.4);
  spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(mid), '-i', inputPath, '-frames:v', '1', '-vf', 'scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:black', thumb]);
  if (existsSync(thumb)) thumbs.push({ path: thumb, label: `#${m.rank}  ${fmtTime(m.start)}  (score ${Math.round(m.score)})` });
  console.log(`  #${m.rank}  ${m.timecode}  score=${Math.round(m.score)}  avg=${m.avg_rms}  peak=${m.peak_rms}`);
}

const gridPath = join(outDir, 'moments-grid.jpg');
const py = `
from PIL import Image, ImageDraw
items = ${JSON.stringify(thumbs)}
if items:
    cols = min(3, len(items))
    rows = (len(items) + cols - 1) // cols
    g = Image.new("RGB", (480*cols, 294*rows), (12,12,14))
    d = ImageDraw.Draw(g)
    for i, it in enumerate(items):
        im = Image.open(it["path"])
        x, y = (i % cols) * 480, (i // cols) * 294
        g.paste(im, (x, y + 24))
        d.text((x + 8, y + 6), it["label"], fill=(240,248,242))
    g.save(${JSON.stringify(gridPath)}, quality=88)
`;
spawnSync('python', ['-c', py], { encoding: 'utf8' });
console.log(`[MOMENTS] DONE -> ${jsonPath}`);
console.log(`[MOMENTS] GRID -> ${gridPath}`);
