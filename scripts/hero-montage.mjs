#!/usr/bin/env node
/**
 * ReelPress Multi-Shot Hero Trailer / Fan-Edit Montage Engine (zero npm deps, Node 18+)
 * Cuts, reorders, speed-ramps, shakes, flashes, unifies CC + grain + 2.39:1 scope bars,
 * builds a real trailer audio arc (tension -> riser -> SILENCE DROP -> boom + beat -> sting),
 * adds crisp PIL-rendered title cards, masters to -14 LUFS, and writes a labeled 4x3 QA grid.
 *
 * Usage:
 *   node scripts/hero-montage.mjs --plan montage-plan.json --out final.mp4 [--qa]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PRESETS = JSON.parse(readFileSync(resolve(__dirname, '../skills/hero-fan-edit/presets.json'), 'utf8')).presets;
const SFX_DIR = resolve(__dirname, '../sfx');
const REELS_SFX_DIR = process.env.REELS_SFX_DIR || 'D:/reel-skills/sfx-reels';

const FFMPEG = process.env.FFMPEG_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe' : 'ffmpeg');
const FFPROBE = process.env.FFPROBE_PATH || (existsSync('D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe') ? 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe' : 'ffprobe');
const WORK_ROOT = process.env.WORKER_TMP_DIR || (process.platform === 'win32' && existsSync('D:/') ? 'D:/reelpress-worker-tmp' : join(tmpdir(), 'reelpress-montage'));

const args = process.argv.slice(2);
const getArg = (f, d = '') => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const planPath = resolve(getArg('--plan'));
const outPath = resolve(getArg('--out'));
const wantQa = args.includes('--qa');

if (!planPath || !existsSync(planPath) || !outPath) {
  console.error('Usage: node scripts/hero-montage.mjs --plan montage-plan.json --out final.mp4 [--qa]');
  process.exit(1);
}

const plan = JSON.parse(readFileSync(planPath, 'utf8').replace(/^\uFEFF/, ''));
const preset = PRESETS[plan.preset || 'doomsday-emerald'] || PRESETS['doomsday-emerald'];
const W = Number(plan.width || 1920);
const H = Number(plan.height || 1080);
const FPS = Number(plan.fps || 30);
const SCOPE = plan.scope !== false && W > H;
const BAR_H = SCOPE ? Math.round((H - W / 2.39) / 2) : 0;

const jobDir = join(WORK_ROOT, `mtg_${Date.now().toString(36)}`);
mkdirSync(jobDir, { recursive: true });
const outParent = resolve(outPath, '..');
if (!existsSync(outParent)) mkdirSync(outParent, { recursive: true });

function renderTitlePng(outPng, title, subtitle, accentHex = '#1DB954') {
  const py = `
from PIL import Image, ImageDraw, ImageFont
W, H = ${W}, ${H}
img = Image.new("RGB", (W, H), (4, 6, 5))
d = ImageDraw.Draw(img)
def load_font(sz, bold=True):
    cands = (
        [r"C:\\Windows\\Fonts\\segoeuib.ttf", r"C:\\Windows\\Fonts\\arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"]
        if bold else
        [r"C:\\Windows\\Fonts\\segoeui.ttf", r"C:\\Windows\\Fonts\\arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"]
    )
    for p in cands:
        try: return ImageFont.truetype(p, sz)
        except: pass
    return ImageFont.load_default()
def draw_tracked(text, y, fnt, color, tracking=14):
    widths = [d.textbbox((0,0), ch, font=fnt)[2] for ch in text]
    total = sum(widths) + tracking * max(0, len(text) - 1)
    x = (W - total) // 2
    for ch, cw in zip(text, widths):
        d.text((x, y), ch, font=fnt, fill=color)
        x += cw + tracking
f_main = load_font(int(min(W, H) * 0.105), True)
f_sub = load_font(int(min(W, H) * 0.025), False)
title = ${JSON.stringify(title)}
sub = ${JSON.stringify(subtitle)}
trk_main = max(4, int(min(W, H) * 0.014))
while f_main.size > 28:
    tw = sum(d.textbbox((0,0), ch, font=f_main)[2] for ch in title) + trk_main * max(0, len(title) - 1)
    if tw <= int(W * 0.84):
        break
    f_main = load_font(f_main.size - 6, True)
    trk_main = max(3, int(trk_main * 0.9))
draw_tracked(title, int(H * 0.43), f_main, (244, 248, 245), tracking=trk_main)
rule_y = int(H * 0.43) + f_main.size + int(min(W, H) * 0.032)
d.rectangle([W//2 - 44, rule_y, W//2 + 44, rule_y + 4], fill=${JSON.stringify(accentHex)})
if sub:
    trk_sub = max(2, int(min(W, H) * 0.006))
    while f_sub.size > 14:
        sw = sum(d.textbbox((0,0), ch, font=f_sub)[2] for ch in sub) + trk_sub * max(0, len(sub) - 1)
        if sw <= int(W * 0.86):
            break
        f_sub = load_font(f_sub.size - 2, False)
        trk_sub = max(1, trk_sub - 1)
    draw_tracked(sub, rule_y + int(min(W, H) * 0.026), f_sub, (182, 200, 188), tracking=trk_sub)
img.save(${JSON.stringify(outPng)})
`;
  const script = join(jobDir, 'make_title.py');
  writeFileSync(script, py, 'utf8');
  const r = spawnSync('python', [script], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`Title render failed: ${r.stderr}`);
}

function probeDuration(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  const d = Number((r.stdout || '').trim());
  return Number.isFinite(d) && d > 0 ? d : 0;
}

try {
  const segFiles = [];
  const segMeta = [];
  const planStarts = [];
  let planCursor = 0;
  let actualCursor = 0;

  // 1. Render every shot segment with its own speed ramp, optional shake, flash, push-zoom, and unified CC!
  for (let i = 0; i < plan.shots.length; i++) {
    const s = plan.shots[i];
    const segOut = join(jobDir, `seg_${String(i).padStart(2, '0')}.mp4`);
    const dur = Number(s.dur);

    if (s.type === 'black') {
      spawnSync(FFMPEG, [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-f', 'lavfi', '-i', `color=c=black:s=${W}x${H}:r=${FPS}:d=${dur.toFixed(3)}`,
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', segOut,
      ]);
    } else if (s.type === 'title') {
      const png = join(jobDir, `title_${i}.png`);
      renderTitlePng(png, s.title || 'DOOMSDAY', s.subtitle || '', s.accent || '#1DB954');
      const fadeOut = s.fadeOut ?? 0.9;
      const frames = Math.max(1, Math.round(dur * FPS));
      const vf = `scale=${W}:${H},zoompan=z='1.0+0.035*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS},fade=t=in:st=0:d=0.14,fade=t=out:st=${Math.max(0.1, dur - fadeOut).toFixed(2)}:d=${fadeOut.toFixed(2)}${BAR_H > 0 ? `,drawbox=x=0:y=0:w=iw:h=${BAR_H}:color=black:t=fill,drawbox=x=0:y=ih-${BAR_H}:w=iw:h=${BAR_H}:color=black:t=fill` : ''},format=yuv420p`;
      const r = spawnSync(FFMPEG, [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-loop', '1', '-i', png,
        '-vf', vf, '-frames:v', String(frames), '-r', String(FPS),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', segOut,
      ], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`Title segment failed: ${r.stderr}`);
    } else {
      const file = resolve(s.file);
      if (!existsSync(file)) throw new Error(`Missing shot clip: ${file}`);
      const speed = Number(s.speed || 1.0);
      const ss = Number(s.start || 0);
      const srcNeed = dur * speed + 0.3;
      const padW = Math.ceil((W * 1.06) / 2) * 2;
      const padH = Math.ceil((H * 1.06) / 2) * 2;
      const amp = Number(s.shakeAmp ?? preset.shakeAmp);
      const shake = s.shake
        ? `,scale=${padW}:${padH},crop=${W}:${H}:x='(${padW - W})/2+exp(-t*14)*sin(t*82)*${amp}':y='(${padH - H})/2+exp(-t*14)*cos(t*63)*${Math.round(amp * 0.7)}'`
        : '';
      const flash = s.flash
        ? `,eq=brightness='between(t\\,0\\,0.11)*(1-t/0.11)*${Number(s.flashPeak ?? preset.flashPeak)}':eval=frame`
        : '';
      const grain = preset.grain > 0 ? `,noise=alls=${preset.grain}:allf=t` : '';
      const vig = preset.vignette ? `,vignette=${preset.vignette}` : '';
      const scope = BAR_H > 0 ? `,drawbox=x=0:y=0:w=iw:h=${BAR_H}:color=black:t=fill,drawbox=x=0:y=ih-${BAR_H}:w=iw:h=${BAR_H}:color=black:t=fill` : '';
      const fadeIn = s.fadeIn ? `,fade=t=in:st=0:d=${Number(s.fadeIn).toFixed(2)}` : '';
      const vp = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], { encoding: 'utf8' });
      const [srcW, srcH] = String(vp.stdout || '1920,1080').trim().split(',').map(Number);
      const fitVert = H > W && srcW > 0 && srcH > 0 && (srcW / srcH) / (W / H) > 1.25;
      const frames = Math.max(1, Math.round(dur * FPS));
      const zoom = s.zoom ? `,zoompan=z='1.0+${Number(s.zoom)}*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS}` : '';
      const ffClipArgs = ['-y', '-hide_banner', '-loglevel', 'error', '-ss', ss.toFixed(3), '-i', file, '-t', srcNeed.toFixed(3)];
      if (fitVert) {
        const fc = `[0:v]setpts=${(1 / speed).toFixed(4)}*PTS,split=2[bg][fg];`
          + `[bg]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=10:2,scale=${W}:${H}:flags=bilinear,eq=brightness=-0.20:saturation=0.50[bg2];`
          + `[fg]${preset.cc}${vig}${grain}${flash},scale=${W}:${H}:force_original_aspect_ratio=decrease[fg2];`
          + `[bg2][fg2]overlay=(W-w)/2:(H-h)/2${shake}${fadeIn},format=yuv420p[vout]`;
        ffClipArgs.push('-filter_complex', fc, '-map', '[vout]');
      } else {
        const vf = `setpts=${(1 / speed).toFixed(4)}*PTS,scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}${zoom},${preset.cc}${vig}${grain}${flash}${shake}${scope}${fadeIn},format=yuv420p`;
        ffClipArgs.push('-vf', vf);
      }
      ffClipArgs.push('-t', dur.toFixed(3), '-an', '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', segOut);
      const r = spawnSync(FFMPEG, ffClipArgs, { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`Shot ${i} (${s.label || s.file}) failed: ${r.stderr}`);
    }

    const actualDur = probeDuration(segOut) || dur;
    planStarts.push({ planStart: planCursor, actualStart: actualCursor, dur: actualDur });
    segFiles.push(segOut);
    segMeta.push({ label: s.label || s.type || `shot_${i}`, start: actualCursor, dur: actualDur, file: segOut });
    planCursor += dur;
    actualCursor += actualDur;
    console.log(`[MONTAGE] shot ${String(i + 1).padStart(2, '0')}: ${s.label || s.type} (plan=${dur.toFixed(2)}s actual=${actualDur.toFixed(2)}s @ ${actualCursor.toFixed(2)}s)`);
  }

  const listFile = join(jobDir, 'concat.txt');
  writeFileSync(listFile, segFiles.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
  const videoOnly = join(jobDir, 'video_only.mp4');
  const rc = spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', videoOnly], { encoding: 'utf8' });
  if (rc.status !== 0) throw new Error(`Concat failed: ${rc.stderr}`);

  const totalDur = Number((probeDuration(videoOnly) || actualCursor).toFixed(3));
  // Remap planned audio cue timestamps onto actual frame-accurate shot boundaries (eliminates cumulative drift!)
  function snapToActual(plannedT) {
    for (let i = planStarts.length - 1; i >= 0; i--) {
      if (plannedT >= planStarts[i].planStart - 0.005) {
        return Math.max(0, Number((planStarts[i].actualStart + (plannedT - planStarts[i].planStart)).toFixed(3)));
      }
    }
    return Math.max(0, Number(plannedT));
  }

  // 2. Build real trailer audio arc from plan.audio with exact peak-aligned timing & true silence gating!
  const aInputs = ['-i', videoOnly];
  const aParts = [];
  const aMix = [];
  let idx = 1;
  for (const ev of (plan.audio || [])) {
    const f = ev.file.startsWith('sfx:')
      ? join(SFX_DIR, ev.file.slice(4))
      : ev.file.startsWith('reels:')
        ? join(REELS_SFX_DIR, ev.file.slice(6))
        : resolve(ev.file);
    if (!existsSync(f)) { console.warn('[MONTAGE] missing audio (skipped safely):', f); continue; }
    const atSec = snapToActual(Number(ev.at || 0));
    const atMs = Math.max(0, Math.round(atSec * 1000));
    const vol = Number(ev.vol ?? 0.8);
    const trims = [];
    if (ev.ss) trims.push(`atrim=start=${Number(ev.ss).toFixed(3)}`);
    if (ev.dur) trims.push(`atrim=duration=${Number(ev.dur).toFixed(3)}`);
    trims.push('asetpts=PTS-STARTPTS', 'aresample=48000');
    if (ev.lowpass) trims.push(`lowpass=f=${Number(ev.lowpass)}`);
    if (ev.fadeIn) trims.push(`afade=t=in:st=0:d=${Number(ev.fadeIn).toFixed(2)}`);
    if (ev.fadeOut && ev.dur) trims.push(`afade=t=out:st=${Math.max(0, Number(ev.dur) - Number(ev.fadeOut)).toFixed(2)}:d=${Number(ev.fadeOut).toFixed(2)}`);
    trims.push(`volume=${vol}`, `adelay=${atMs}|${atMs}`);
    aInputs.push('-i', f);
    aParts.push(`[${idx}:a]${trims.join(',')}[a${idx}]`);
    aMix.push(`[a${idx}]`);
    idx++;
  }

  // Optional hard silence window (guarantees TRUE dead-silence drop even with reverb/tails!)
  const silenceGate = (plan.silenceWindows || [])
    .map((sw) => `volume=enable='between(t\\,${snapToActual(sw.start).toFixed(3)}\\,${snapToActual(sw.end).toFixed(3)})':volume=0`)
    .join(',');

  const audioFilter = aMix.length
    ? `${aParts.join(';')};${aMix.join('')}amix=inputs=${aMix.length}:duration=longest:normalize=0,atrim=0:${totalDur.toFixed(3)}${silenceGate ? `,${silenceGate}` : ''},loudnorm=I=-14:TP=-1.0:LRA=11[aout]`
    : `anullsrc=r=48000:cl=stereo,atrim=0:${totalDur.toFixed(3)}[aout]`;

  const rf = spawnSync(FFMPEG, [
    '-y', '-hide_banner', '-loglevel', 'error', ...aInputs,
    '-filter_complex', audioFilter,
    '-map', '0:v:0', '-map', '[aout]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart', outPath,
  ], { encoding: 'utf8' });
  if (rf.status !== 0) throw new Error(`Mux failed: ${rf.stderr}`);

  const mb = (statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`[MONTAGE] DONE -> ${outPath} (${mb} MB · ${W}x${H}@${FPS}fps · ${totalDur.toFixed(2)}s · ${segFiles.length} shots)`);

  if (wantQa) {
    const qaThumbs = [];
    for (let i = 0; i < segMeta.length; i++) {
      const m = segMeta[i];
      const tMid = (m.start + Math.min(m.dur * 0.45, 0.55)).toFixed(2);
      const jpg = join(jobDir, `qa_${i}.jpg`);
      spawnSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-ss', tMid, '-i', outPath, '-frames:v', '1', '-vf', 'scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:black', jpg]);
      if (existsSync(jpg)) qaThumbs.push({ jpg, label: `${String(i + 1).padStart(2, '0')} ${m.label} (${m.start.toFixed(1)}s)` });
    }
    const qaPath = outPath.replace(/\.mp4$/i, '-qa.jpg');
    const py = `
from PIL import Image, ImageDraw
items = ${JSON.stringify(qaThumbs)}
cols, rows = 3, (len(items) + 2) // 3
grid = Image.new("RGB", (480*cols, 294*rows), (12, 12, 14))
d = ImageDraw.Draw(grid)
for idx, it in enumerate(items):
    im = Image.open(it["jpg"])
    x, y = (idx % cols) * 480, (idx // cols) * 294
    grid.paste(im, (x, y + 24))
    d.text((x + 8, y + 6), it["label"], fill=(235, 248, 240))
grid.save(${JSON.stringify(qaPath)}, quality=88)
`;
    const qs = join(jobDir, 'make_qa.py');
    writeFileSync(qs, py, 'utf8');
    spawnSync('python', [qs]);
    console.log(`[MONTAGE] QA -> ${qaPath} (${qaThumbs.length} distinct shots)`);
  }
} finally {
  rmSync(jobDir, { recursive: true, force: true });
}
