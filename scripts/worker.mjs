#!/usr/bin/env node
/**
 * ReelPress Path A Render Worker (zero npm dependencies, Node 18+)
 * Runs locally on your PC (D:\) for $0/mo — and drops straight into a Path B Docker container later.
 *
 * Normal mode (polls Supabase queue):
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/worker.mjs
 *   (add --once to process a single queued job and exit)
 *
 * Local dry-run test (no Supabase needed):
 *   node scripts/worker.mjs --dry-run --input in.mp4 --out out.mp4 --grade bright-lift --lift 18 --aspect 9:16 --fps 30
 */
import { spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const GRADES_FILE = resolve(__dirname, '../styles/color-grades.json');
const GRADES = JSON.parse(readFileSync(GRADES_FILE, 'utf8')).presets || [];

const SUPA_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPA_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const WORKER_TOKEN = process.env.WORKER_TOKEN || '';
const EDGE_API = process.env.SUPABASE_EDGE_API_URL || (SUPA_URL ? `${SUPA_URL}/functions/v1/reelpress-api` : '');
const USE_EDGE_WORKER = Boolean(WORKER_TOKEN && EDGE_API && !SUPA_KEY);
const RAW_BUCKET = process.env.RAW_BUCKET || 'raw-uploads';
const OUTPUT_BUCKET = process.env.OUTPUT_BUCKET || 'rendered-outputs';
const POLL_MS = Math.max(2000, Number(process.env.POLL_MS || 10000));
const FFMPEG = process.env.FFMPEG_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe' : 'ffmpeg');
const FFPROBE = process.env.FFPROBE_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe' : 'ffprobe');
const WORK_ROOT = process.env.WORKER_TMP_DIR || (process.platform === 'win32' && existsSync('D:/') ? 'D:/reelpress-worker-tmp' : join(tmpdir(), 'reelpress-worker'));
const PREVIEW_720P = process.env.FREE_PREVIEW_720P === '1';

const args = process.argv.slice(2);
const getArg = (flag, def = '') => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : def;
};
const ONCE = args.includes('--once');
const DRY_RUN = args.includes('--dry-run');

function redact(msg) {
  let s = String(msg || '').slice(0, 400);
  if (SUPA_KEY) s = s.split(SUPA_KEY).join('[REDACTED]');
  if (WORKER_TOKEN) s = s.split(WORKER_TOKEN).join('[REDACTED]');
  return s.replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]').replace(/fai_[A-Za-z0-9_-]+/g, '[REDACTED]');
}

function isSafePublicUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h === '::1' || h === '[::1]') return false;
    if (/^(127\.|10\.|169\.254\.|192\.168\.|0\.)/.test(h)) return false;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return false;
    return true;
  } catch {
    return false;
  }
}

function resolveDimensions(aspectStr) {
  const s = String(aspectStr || '9:16');
  if (s.includes('16:9')) return PREVIEW_720P ? [1280, 720] : [1920, 1080];
  if (s.includes('1:1')) return PREVIEW_720P ? [720, 720] : [1080, 1080];
  return PREVIEW_720P ? [720, 1280] : [1080, 1920];
}

const LIFTING_GRADES = new Set(['bright-lift', 'keylight-warm']);

function probeVideoInfo(filePath) {
  const r = spawnSync(
    FFPROBE,
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  try {
    const s = JSON.parse(r.stdout || '{}')?.streams?.[0];
    return { width: Number(s?.width || 0), height: Number(s?.height || 0) };
  } catch {
    return { width: 0, height: 0 };
  }
}

function resolveGradeFilter(gradeId, liftPct) {
  const preset = GRADES.find((g) => g.id === gradeId) || GRADES.find((g) => g.id === 'clean-natural');
  let gradeFilter = preset?.ffmpeg || 'eq=contrast=1.04:saturation=1.02';
  if (gradeFilter.includes('lut3d=')) {
    gradeFilter = 'eq=contrast=1.04:saturation=1.02';
  }
  const lift = Math.max(0, Math.min(40, Number(liftPct || 0)));
  // Never double-stack gamma on top of grades that already lift shadows (prevents milky washed-out blacks!)
  const extraLift = lift > 0 && !LIFTING_GRADES.has(gradeId)
    ? `,eq=gamma=${(1 + lift / 120).toFixed(2)}:brightness=${(lift / 900).toFixed(3)}`
    : '';
  return `${gradeFilter}${extraLift}`;
}

function buildFilterComplex(gradeId, liftPct, aspectStr, inputInfo) {
  const [w, h] = resolveDimensions(aspectStr);
  const grade = resolveGradeFilter(gradeId, liftPct);
  const inAspect = inputInfo.width > 0 && inputInfo.height > 0 ? inputInfo.width / inputInfo.height : w / h;
  const outAspect = w / h;
  const mismatch = Math.max(inAspect / outAspect, outAspect / inAspect) > 1.25;

  if (mismatch) {
    // Non-destructive cinema fit: preserves 100% of faces & baked-in text over a dark blurred backdrop
    return {
      isComplex: true,
      filter: `[0:v]split=2[bg][fg];[bg]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=10:2,scale=${w}:${h}:flags=bilinear,eq=brightness=-0.16:saturation=0.55[bg2];[fg]${grade},scale=${w}:${h}:force_original_aspect_ratio=decrease[fg2];[bg2][fg2]overlay=(W-w)/2:(H-h)/2,format=yuv420p[vout]`,
    };
  }
  return {
    isComplex: false,
    filter: `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},${grade},format=yuv420p`,
  };
}

function hasAudioStream(filePath) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', filePath], { encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim().includes('audio');
}

function probeDuration(filePath) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath], { encoding: 'utf8' });
  const d = Number((r.stdout || '').trim());
  return Number.isFinite(d) ? d : 0;
}

const GRADE_TO_PRESET = {
  'doomsday-emerald': 'doomsday-emerald',
  'vision3-500t': 'doomsday-emerald',
  'golden-hour': 'cosmic-gold',
  'portra-400': 'cosmic-gold',
  'silver-noir': 'noir-vigilante',
  'bw-archive': 'noir-vigilante',
  'high-contrast': 'velocity-action',
};

function parseJobDirectives(job) {
  const notes = String(job.notes || '');
  const modeMatch = notes.match(/\[MODE:(montage|captions|grade)\]/i);
  const titleMatch = notes.match(/\[TITLE:([^\]]{1,24})\]/i);
  let mode = modeMatch ? modeMatch[1].toLowerCase() : 'grade';
  if (!modeMatch && (/\[FAN EDIT/i.test(notes) || job.style_id === 'hype-tech-spot' || job.style_id === 'workout-energy')) {
    mode = 'montage';
  } else if (!modeMatch && (job.style_id === 'kinetic-doc' || job.style_id === 'founder-log' || job.style_id === 'podcast-cut')) {
    mode = 'captions';
  }
  const title = titleMatch ? titleMatch[1].trim() : '';
  const preset = GRADE_TO_PRESET[job.grade_id] || 'doomsday-emerald';
  return { mode, title, preset };
}

function renderVideo(inputPath, outputPath, job) {
  if (process.env.RENDER_CMD) {
    const jobJsonPath = `${outputPath}.job.json`;
    writeFileSync(jobJsonPath, JSON.stringify(job, null, 2), 'utf8');
    const r = spawnSync(process.env.RENDER_CMD, {
      shell: true,
      stdio: 'inherit',
      env: { ...process.env, RP_INPUT: inputPath, RP_OUTPUT: outputPath, RP_JOB_JSON: jobJsonPath },
    });
    if (r.status !== 0) throw new Error(`Custom RENDER_CMD exited with ${r.status}`);
    return;
  }

  const { mode, title, preset } = parseJobDirectives(job);
  const aspectArg = String(job.aspect || '').includes('16:9') ? '16:9' : String(job.aspect || '').includes('1:1') ? '1:1' : '9:16';
  const fpsArg = String(job.fps || '30').includes('60') ? '60' : '30';

  if (mode === 'montage') {
    const planFile = `${outputPath}.plan.json`;
    const pArgs = [resolve(__dirname, 'auto-plan.mjs'), '--input', inputPath, '--out', planFile, '--preset', preset, '--aspect', aspectArg, '--fps', fpsArg];
    if (title) pArgs.push('--title', title);
    const pr = spawnSync(process.execPath, pArgs, { stdio: 'inherit' });
    if (pr.status !== 0) throw new Error(`auto-plan failed (${pr.status})`);
    const mr = spawnSync(process.execPath, [resolve(__dirname, 'hero-montage.mjs'), '--plan', planFile, '--out', outputPath], { stdio: 'inherit' });
    if (mr.status !== 0) throw new Error(`hero-montage failed (${mr.status})`);
    rmSync(planFile, { force: true });
    return;
  }

  if (mode === 'captions') {
    const ar = spawnSync(process.execPath, [
      resolve(__dirname, 'auto-edit.mjs'),
      '--input', inputPath, '--out', outputPath,
      '--grade', job.grade_id || 'clean-natural',
      '--lift', String(job.lift_pct ?? 0),
      '--aspect', aspectArg, '--fps', fpsArg, '--captions',
    ], { stdio: 'inherit' });
    if (ar.status !== 0) throw new Error(`auto-edit failed (${ar.status})`);
    return;
  }

  const inputInfo = probeVideoInfo(inputPath);
  const fc = buildFilterComplex(job.grade_id, job.lift_pct, job.aspect, inputInfo);
  const fpsNum = String(job.fps || '30').includes('60') ? '60' : '30';
  const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error', '-i', inputPath];
  if (fc.isComplex) {
    ffArgs.push('-filter_complex', fc.filter, '-map', '[vout]');
    if (hasAudioStream(inputPath)) ffArgs.push('-map', '0:a:0');
  } else {
    ffArgs.push('-vf', fc.filter);
  }
  ffArgs.push('-r', fpsNum, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', PREVIEW_720P ? '23' : '19', '-movflags', '+faststart');
  if (hasAudioStream(inputPath)) {
    ffArgs.push('-af', 'loudnorm=I=-14:TP=-1.0:LRA=11', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000');
  } else {
    ffArgs.push('-an');
  }
  ffArgs.push(outputPath);

  const r = spawnSync(FFMPEG, ffArgs, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`FFmpeg failed: ${(r.stderr || '').trim()}`);
  const dur = probeDuration(outputPath);
  if (dur <= 0 || !existsSync(outputPath) || statSync(outputPath).size < 1024) {
    throw new Error('Rendered MP4 failed integrity check (empty or 0s duration).');
  }
}

async function patchJob(id, fields, guardStatus = null) {
  const query = guardStatus
    ? `id=eq.${encodeURIComponent(id)}&status=eq.${encodeURIComponent(guardStatus)}`
    : `id=eq.${encodeURIComponent(id)}`;
  const r = await fetch(`${SUPA_URL}/rest/v1/render_jobs?${query}`, {
    method: 'PATCH',
    headers: {
      apikey: SUPA_KEY,
      Authorization: `Bearer ${SUPA_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(fields),
  });
  if (!r.ok) throw new Error(`Supabase PATCH failed (${r.status})`);
  return r.json();
}

async function downloadRaw(job, destPath) {
  if (job.raw_storage_path) {
    const r = await fetch(`${SUPA_URL}/storage/v1/object/${encodeURIComponent(RAW_BUCKET)}/${job.raw_storage_path}`, {
      headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` },
    });
    if (!r.ok || !r.body) throw new Error(`Failed to download raw clip (${r.status})`);
    await pipeline(Readable.fromWeb(r.body), createWriteStream(destPath));
    return;
  }
  if (job.footage_url) {
    if (!isSafePublicUrl(job.footage_url)) throw new Error('Blocked unsafe or private footage URL.');
    const r = await fetch(job.footage_url, { redirect: 'follow' });
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (!r.ok || !r.body) throw new Error(`Footage URL download failed (${r.status})`);
    if (ct.includes('text/html')) {
      throw new Error('Footage URL returned an HTML webpage (use direct upload instead of a Drive share page).');
    }
    await pipeline(Readable.fromWeb(r.body), createWriteStream(destPath));
    return;
  }
  throw new Error('Job has neither an uploaded raw file nor a direct video URL.');
}

async function uploadOutput(jobId, filePath) {
  const objectPath = `jobs/${jobId}/final.mp4`;
  const buf = readFileSync(filePath);
  const r = await fetch(`${SUPA_URL}/storage/v1/object/${encodeURIComponent(OUTPUT_BUCKET)}/${objectPath}`, {
    method: 'POST',
    headers: {
      apikey: SUPA_KEY,
      Authorization: `Bearer ${SUPA_KEY}`,
      'Content-Type': 'video/mp4',
      'x-upsert': 'true',
    },
    body: buf,
  });
  if (!r.ok) throw new Error(`Output upload failed (${r.status}). Ensure bucket "${OUTPUT_BUCKET}" exists.`);
  return objectPath;
}

async function edgeUpdateJob(id, fields) {
  const r = await fetch(`${EDGE_API}/worker/update`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${WORKER_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...fields }),
  });
  if (!r.ok) throw new Error(`Worker update failed (${r.status})`);
}

async function processNextJob() {
  let job = null;
  let rawDownloadUrl = null;
  let outputPathRemoteTarget = null;
  let outputUploadUrl = null;

  if (USE_EDGE_WORKER) {
    const claimResp = await fetch(`${EDGE_API}/worker/claim`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${WORKER_TOKEN}` },
    });
    if (!claimResp.ok) throw new Error(`Edge claim failed (${claimResp.status})`);
    const data = await claimResp.json();
    if (!data?.job) return false;
    job = data.job;
    rawDownloadUrl = data.rawDownloadUrl || null;
    outputPathRemoteTarget = data.outputPath || `jobs/${job.id}/final.mp4`;
    outputUploadUrl = data.outputUploadUrl || null;
  } else {
    const listResp = await fetch(
      `${SUPA_URL}/rest/v1/render_jobs?status=in.(queued-family-beta,queued)&order=created_at.asc&limit=1`,
      { headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` } }
    );
    if (!listResp.ok) throw new Error(`Queue poll failed (${listResp.status})`);
    const rows = await listResp.json();
    if (!Array.isArray(rows) || !rows.length) return false;
    job = rows[0];
    const claimed = await patchJob(job.id, { status: 'rendering', progress_note: 'Claimed by worker — downloading video...' }, job.status);
    if (!Array.isArray(claimed) || !claimed.length) return false;
  }

  const update = (fields) => USE_EDGE_WORKER ? edgeUpdateJob(job.id, fields) : patchJob(job.id, fields);
  const jobDir = join(WORK_ROOT, job.id);
  mkdirSync(jobDir, { recursive: true });
  const inputPath = join(jobDir, 'input.mp4');
  const outputPath = join(jobDir, 'final.mp4');

  console.log(`[WORKER] Processing ${job.id} (${job.style_id} / ${job.grade_id} / ${job.aspect})`);
  try {
    if (USE_EDGE_WORKER && rawDownloadUrl) {
      const rr = await fetch(rawDownloadUrl);
      if (!rr.ok || !rr.body) throw new Error(`Signed raw download failed (${rr.status})`);
      await pipeline(Readable.fromWeb(rr.body), createWriteStream(inputPath));
    } else {
      await downloadRaw(job, inputPath);
    }
    await update({ progress_note: 'Color grading, framing & normalizing audio (-14 LUFS)...' });
    renderVideo(inputPath, outputPath, job);
    await update({ progress_note: 'Uploading rendered MP4...' });
    let finalRemotePath = outputPathRemoteTarget;
    if (USE_EDGE_WORKER && outputUploadUrl) {
      const buf = readFileSync(outputPath);
      const ur = await fetch(outputUploadUrl, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: buf });
      if (!ur.ok) throw new Error(`Signed output upload failed (${ur.status})`);
    } else {
      finalRemotePath = await uploadOutput(job.id, outputPath);
    }
    await update({
      status: 'done',
      output_storage_path: finalRemotePath,
      progress_note: 'Ready for download',
      error_message: null,
    });
    console.log(`[WORKER] DONE ${job.id} -> ${finalRemotePath}`);
  } catch (err) {
    const safeErr = redact(err?.message || err);
    console.error(`[WORKER] FAILED ${job.id}: ${safeErr}`);
    await update({ status: 'failed', progress_note: 'Render failed', error_message: safeErr }).catch(() => {});
  } finally {
    rmSync(jobDir, { recursive: true, force: true });
  }
  return true;
}

async function main() {
  if (DRY_RUN) {
    const inFile = resolve(getArg('--input'));
    const outFile = resolve(getArg('--out', join(WORK_ROOT, 'dry-run-out.mp4')));
    if (!inFile || !existsSync(inFile)) {
      console.error('Usage: node scripts/worker.mjs --dry-run --input <video.mp4> [--out out.mp4] [--grade bright-lift] [--lift 18] [--aspect 9:16] [--fps 30]');
      process.exit(1);
    }
    const outParent = resolve(outFile, '..');
    if (!existsSync(outParent)) mkdirSync(outParent, { recursive: true });
    const job = {
      id: 'rp_dryrun',
      grade_id: getArg('--grade', 'bright-lift'),
      lift_pct: Number(getArg('--lift', '18')),
      aspect: getArg('--aspect', '9:16 (1080×1920)'),
      fps: getArg('--fps', '30 fps'),
    };
    console.log(`[DRY-RUN] ${inFile} -> ${outFile}`, job);
    renderVideo(inFile, outFile, job);
    console.log(`[DRY-RUN] OK · ${(statSync(outFile).size / (1024 * 1024)).toFixed(2)} MB · ${probeDuration(outFile).toFixed(2)}s`);
    return;
  }

  if (!SUPA_URL || (!SUPA_KEY && !WORKER_TOKEN)) {
    console.error('Missing SUPABASE_URL + (WORKER_TOKEN or SUPABASE_SERVICE_ROLE_KEY). See VERCEL_SETUP.md (or pass --dry-run).');
    process.exit(1);
  }

  mkdirSync(WORK_ROOT, { recursive: true });
  console.log(`[WORKER] Polling ${USE_EDGE_WORKER ? EDGE_API : SUPA_URL} every ${POLL_MS}ms (mode=${USE_EDGE_WORKER ? 'edge-token' : 'service-role'}, tmp=${WORK_ROOT}, 720p=${PREVIEW_720P})`);
  do {
    try {
      const worked = await processNextJob();
      if (ONCE) break;
      if (!worked) await new Promise((r) => setTimeout(r, POLL_MS));
    } catch (err) {
      console.error('[WORKER] Poll error:', redact(err?.message || err));
      if (ONCE) process.exit(1);
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
  } while (true);
}

main();
