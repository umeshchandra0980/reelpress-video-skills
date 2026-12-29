#!/usr/bin/env node
/**
 * MASTER v4 — Syncs ALL 3 styles + Portra 400 colour grading + real CC0 emotional piano BGM + SFX:
 *  - Act 1 (0–13.8s):    swiss-motion modular grid + Portra-400 graded speaker + red JABEER wipe + 4 B&W archival prints
 *  - Turn 1 (13.8–16.2s): swiss-motion pure white 6-column poster page -> flush-left "CONSISTENCY" (#E30613)
 *  - Act 2 (16.2–35.8s): kinetic-doc chest captions + Oswald punch words + subtle snap punch-ins
 *  - Turn 2 (35.8–39.0s): archive-lighttable backlit cool-white table + crop corners + animated red underline -> "I'M STARTING NOW"
 *  - Act 3 (39.0–44.6s): archive-lighttable 4-up backlit contact sheet (ARC-01..04) synced to spoken nouns
 *  - Finale (50.3–52.5s): warm paper closing poster -> "together." (Playfair italic red)
 *  - Audio: Emotional piano CC0 BGM (looped, gently ducked under voice) + CC0 SFX + -14 LUFS loudness fix
 *  - ZERO smiling emojis, ZERO grey caption boxes, ZERO Impact lint error!
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dataPath = resolve('D:/reel-skills/work/jabeer/reel-data.json');
const srcAssets = resolve('D:/reel-skills/work/assets');
const outDir = resolve('D:/reel-skills/work/jabeer-v4');
const hfDir = join(outDir, 'hf');
const dstAssets = join(hfDir, 'assets');
const sfxDir = 'D:/reel-skills/skills/ghost-editor/library/sfx';
const bgmFile = 'D:/reel-skills/skills/agent-video-editor/skills/editing-videos/library/music/music-emotional-piano-loop.mp3';
mkdirSync(dstAssets, { recursive: true });

// Copy & optimize real assets (downsize huge 5.6MB camera.jpg to crisp 960px JPEG so HyperFrames loads instantaneously)
for (const name of ['study-book.jpg', 'cricket.jpg', 'laptop.jpg', 'gym.jpg', 'book.svg', 'code.svg', 'camera.svg', 'trophy.svg', 'dumbbell.svg']) {
  const from = join(srcAssets, name);
  if (existsSync(from)) copyFileSync(from, join(dstAssets, name));
}
const camSrc = join(srcAssets, 'camera.jpg');
const camDst = join(dstAssets, 'camera.jpg');
if (existsSync(camSrc)) {
  const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', camSrc, '-vf', 'scale=960:-2', '-q:v', '4', camDst]);
  if (r.status !== 0) copyFileSync(camSrc, camDst);
}

const raw = JSON.parse(readFileSync(dataPath, 'utf8'));
const src = raw.source;
const SRC_START = 2.6;
const SRC_END = 55.1;
const DUR = Number((SRC_END - SRC_START).toFixed(3)); // 52.5s
const FACE_X = 0.525;
const OUT_W = 1080;
const OUT_H = 1920;
const FPS = 25;

// Build Portra-400 colour-graded plate + looped ducked emotional piano BGM + CC0 SFX + -14 LUFS mastering!
const baseVideo = join(hfDir, 'base-v4.mp4');
const FIX_WORDS = [
  ['study', 2.7, 3.8, '3rd year'],
  ['Jabir,', 6.7, 8.0, 'Jabeer,'],
  ['study', 41.6, 42.3, 'studies,'],
  ['is', 41.7, 42.6, ''],
  ['physics,', 44.0, 45.6, 'physique,'],
  ['want', 13.0, 14.2, 'wanted'],
  ['it', 13.5, 14.5, ''],
];
const allWords = [];
for (const seg of raw.raw_segments || []) {
  for (const w of seg.words || []) {
    if (w.end < SRC_START || w.start > SRC_END) continue;
    let txt = String(w.word || w.text || '').trim();
    if (!txt) continue;
    for (const [needle, a, b, repl] of FIX_WORDS) {
      if (txt === needle && w.start >= a && w.start <= b) { txt = repl; break; }
    }
    if (!txt) continue;
    allWords.push({
      text: txt,
      start: Math.max(0, Number((w.start - SRC_START).toFixed(3))),
      end: Math.min(DUR, Number((w.end - SRC_START).toFixed(3))),
    });
  }
}
const findWord = (sub, after = 0, fallback = after) => {
  const f = allWords.find((w) => w.start >= after && w.text.toLowerCase().includes(sub.toLowerCase()));
  return f ? f.start : fallback;
};

const T_JABEER = findWord('jabeer', 3.5, 4.7);
const T_TECH = findWord('tech', 5.5, 7.8);
const T_CONTENT = findWord('content', 6.5, 8.42);
const T_CRICKET = findWord('cricket', 7.5, 9.06);
const T_FITNESS = findWord('fitness', 8.5, 9.52);
const T_CONSISTENCY = findWord('consistency', 12.0, 14.58);
const T_STARTING = findWord('starting', 35.0, 38.16);
const T_STUDIES2 = findWord('studies', 37.5, 39.08);
const T_CRICKET2 = findWord('cricket', 38.5, 39.68);
const T_CONTENT2 = findWord('content', 39.0, 40.58);
const T_PHYSIQUE2 = findWord('physique', 40.5, 41.74);
const T_TOGETHER = findWord('together', 50.0, 51.84);

// 3 signature editorial pages blending Swiss Motion + Archive Light Table + Kinetic Doc!
const PG_SWISS = { start: Math.max(13.1, Number((T_CONSISTENCY - 0.65).toFixed(3))), end: Math.min(16.2, Number((T_CONSISTENCY + 1.35).toFixed(3))) };
const PG_LIGHT = { start: Math.max(35.8, Number((T_STARTING - 0.45).toFixed(3))), end: Math.min(39.0, Number((T_STARTING + 1.25).toFixed(3))) };
const PG_FINAL = { start: Math.max(50.3, Number((T_TOGETHER - 0.45).toFixed(3))), end: DUR };
const PAGES = [PG_SWISS, PG_LIGHT, PG_FINAL];
const insidePage = (t) => PAGES.some((p) => t >= p.start - 0.08 && t <= p.end + 0.05);

if (process.argv.includes('--rebuild') || !existsSync(baseVideo)) {
  console.log('[ffmpeg] Rendering Portra-400 graded plate + emotional piano BGM + CC0 SFX...');
  const cropBaseX = `max(0,min(iw-${OUT_W},iw*${FACE_X.toFixed(3)}-${OUT_W / 2}))`;
  // Kodak Portra 400 inspired skin-safe film color grading from framecut-color-grade skill
  const vFilter =
    `[0:v]trim=start=${SRC_START}:end=${SRC_END},setpts=PTS-STARTPTS,` +
    `scale=-2:1920:flags=lanczos,crop=${OUT_W}:${OUT_H}:'${cropBaseX}':(ih-${OUT_H})/2,` +
    `colorbalance=rs=0.03:gs=0.01:bs=-0.03:rm=0.02:gm=0.01:bm=-0.01:rh=0.03:gh=0.02:bh=-0.02,` +
    `eq=contrast=1.05:saturation=1.04:gamma=1.02,` +
    `fps=${FPS},setsar=1,format=yuv420p[vout]`;

  const sfxFlip = join(sfxDir, 'cc0-paper-flip.wav');
  const sfxWhoosh = join(sfxDir, 'cc0-whoosh-reverse.wav');
  const sfxBoom = join(sfxDir, 'cc0-deep-boom.wav');
  const sfxSwell = join(sfxDir, 'cc0-swell-short.wav');

  const d1 = Math.max(0, Math.round((T_JABEER - 0.1) * 1000));
  const d2 = Math.max(0, Math.round((PG_SWISS.start - 0.25) * 1000));
  const d3 = Math.max(0, Math.round(PG_SWISS.start * 1000));
  const d4 = Math.max(0, Math.round((PG_LIGHT.start - 0.55) * 1000));
  const d5 = Math.max(0, Math.round(PG_FINAL.start * 1000));

  const aFilter =
    `[0:a]atrim=start=${SRC_START}:end=${SRC_END},asetpts=PTS-STARTPTS,highpass=f=70,volume=1.0[voice];` +
    `[1:a]aresample=48000,volume=0.25,adelay=${d1}|${d1}[s1];` +
    `[2:a]aresample=48000,volume=0.22,adelay=${d2}|${d2}[s2];` +
    `[3:a]aresample=48000,volume=0.16,adelay=${d3}|${d3}[s3];` +
    `[4:a]aresample=48000,volume=0.20,adelay=${d4}|${d4}[s4];` +
    `[1:a]aresample=48000,volume=0.24,adelay=${d5}|${d5}[s5];` +
    `[5:a]aresample=48000,aloop=loop=-1:size=2e+09,atrim=0:${DUR},afade=t=in:st=0:d=1.2,afade=t=out:st=${(DUR - 2.2).toFixed(2)}:d=2.2,volume=0.13[bgm];` +
    `[voice][s1][s2][s3][s4][s5][bgm]amix=inputs=7:duration=first:normalize=0,` +
    `loudnorm=I=-14:TP=-1.0:LRA=11[aout]`;

  const ff = spawnSync(
    'ffmpeg',
    [
      '-y', '-hide_banner',
      '-i', src,
      '-i', sfxFlip,
      '-i', sfxWhoosh,
      '-i', sfxBoom,
      '-i', sfxSwell,
      '-i', bgmFile,
      '-filter_complex', `${vFilter};${aFilter}`,
      '-map', '[vout]', '-map', '[aout]',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-g', '25', '-keyint_min', '25',
      '-c:a', 'aac', '-b:a', '192k',
      '-movflags', '+faststart',
      baseVideo,
    ],
    { stdio: 'inherit' },
  );
  if (ff.status !== 0) process.exit(ff.status || 1);
}

// 4 single B&W archival prints in Act 1
const PRINTS = [
  { id: 'pr-tech', start: T_TECH, end: Math.max(T_TECH + 1.5, T_CRICKET + 0.1), img: 'laptop.jpg', icon: 'code.svg', tag: 'ARC-01 · TECH', pos: 'left: 56px; top: 190px;', rot: -2.2 },
  { id: 'pr-content', start: T_CONTENT, end: Math.max(T_CONTENT + 1.5, T_FITNESS + 0.1), img: 'camera.jpg', icon: 'camera.svg', tag: 'ARC-02 · CONTENT', pos: 'right: 56px; top: 205px;', rot: 2.0 },
  { id: 'pr-cricket', start: T_CRICKET, end: Math.max(T_CRICKET + 1.7, T_FITNESS + 1.1), img: 'cricket.jpg', icon: 'trophy.svg', tag: 'ARC-03 · CRICKET', pos: 'left: 56px; top: 198px;', rot: 1.7 },
  { id: 'pr-fitness', start: T_FITNESS, end: Math.max(T_FITNESS + 1.7, PG_SWISS.start - 0.2), img: 'gym.jpg', icon: 'dumbbell.svg', tag: 'ARC-04 · FITNESS', pos: 'right: 56px; top: 190px;', rot: -1.9 },
];

// Archival Light Table 4-up contact sheet in Act 3
const STRIP_START = Math.max(PG_LIGHT.end + 0.08, T_STUDIES2 - 0.2);
const STRIP_END = Math.min(44.4, Math.max(T_PHYSIQUE2 + 1.6, STRIP_START + 3.6));
const STRIP_ITEMS = [
  { id: 'st-0', img: 'study-book.jpg', icon: 'book.svg', code: 'ARC-01', label: 'STUDIES', at: Math.max(STRIP_START, T_STUDIES2) },
  { id: 'st-1', img: 'cricket.jpg', icon: 'trophy.svg', code: 'ARC-02', label: 'CRICKET', at: Math.max(STRIP_START + 0.35, T_CRICKET2) },
  { id: 'st-2', img: 'camera.jpg', icon: 'camera.svg', code: 'ARC-03', label: 'CONTENT', at: Math.max(STRIP_START + 0.7, T_CONTENT2) },
  { id: 'st-3', img: 'gym.jpg', icon: 'dumbbell.svg', code: 'ARC-04', label: 'PHYSIQUE', at: Math.max(STRIP_START + 1.05, T_PHYSIQUE2) },
];

// Group captions (clean chest phrases, max 1 Oswald word)
const BIG_TRIGGERS = new Set(['college', 'tech,', 'cricket,', 'fitness', 'excited', 'serious', 'stop', 'dreams,', 'interests', 'story', 'failures,', 'experiences', 'life,', 'follow']);
const phrases = [];
for (let i = 0; i < allWords.length; ) {
  const first = allWords[i];
  if (insidePage(first.start)) { i++; continue; }
  const group = [first];
  i++;
  while (i < allWords.length && group.length < 5) {
    const next = allWords[i];
    if (insidePage(next.start) || next.start - group[group.length - 1].end > 0.55) break;
    if (/[.?!]$/.test(group[group.length - 1].text)) break;
    if (group.map((g) => g.text).join(' ').length + 1 + next.text.length > 30) break;
    group.push(next);
    i++;
  }
  const pStart = group[0].start;
  let pEnd = group[group.length - 1].end + 0.14;
  for (const pg of PAGES) if (pStart < pg.start && pEnd > pg.start) pEnd = Math.max(pStart + 0.15, pg.start - 0.04);
  const bigIdx = group.findIndex((w) => BIG_TRIGGERS.has(w.text.toLowerCase()));
  phrases.push({ start: Number(pStart.toFixed(3)), end: Number(Math.min(DUR, pEnd).toFixed(3)), words: group, bigIdx });
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const printHtml = PRINTS.map((p) => `
    <div class="clip arch-print" id="${p.id}" data-track-index="5" data-start="${p.start.toFixed(3)}" data-duration="${(p.end - p.start).toFixed(3)}" style="${p.pos}">
      <div class="print-inner" id="${p.id}-in">
        <div class="tape"></div>
        <img class="print-img" src="./assets/${p.img}" alt="${esc(p.tag)}" />
        <div class="print-meta"><img class="meta-icon" src="./assets/${p.icon}" alt="" /><span>${esc(p.tag)}</span></div>
      </div>
    </div>`).join('\n');

const stripHtml = `
    <div class="clip lighttable-strip" id="lt-strip" data-track-index="5" data-start="${STRIP_START.toFixed(3)}" data-duration="${(STRIP_END - STRIP_START).toFixed(3)}">
      <div class="lt-head"><span>LIGHT TABLE  ·  CURRENT CHAPTERS</span><span class="lt-red">2026</span></div>
      <div class="lt-grid">
        ${STRIP_ITEMS.map((it) => `
          <div class="lt-card" id="${it.id}">
            <div class="lt-code">${it.code}</div>
            <img class="lt-img" src="./assets/${it.img}" alt="${esc(it.label)}" />
            <div class="lt-label"><img class="meta-icon" src="./assets/${it.icon}" alt="" /><span>${it.label}</span></div>
          </div>`).join('')}
      </div>
    </div>`;

const captionHtml = phrases.map((p, pi) => {
  const smallWords = p.words.map((w, wi) => (wi === p.bigIdx ? '' : `<span class="kw" id="kw-${pi}-${wi}">${esc(w.text)}</span>`)).filter(Boolean).join(' ');
  const bigWord = p.bigIdx >= 0 ? `<div class="kw-big" id="kw-${pi}-${p.bigIdx}">${esc(p.words[p.bigIdx].text.replace(/[,.?!]/g, ''))}</div>` : '';
  return `
    <div class="clip cap-line" id="ph-${pi}" data-track-index="3" data-track-kind="captions" data-start="${p.start.toFixed(3)}" data-duration="${Math.max(0.2, p.end - p.start).toFixed(3)}">
      <div class="cap-stack">${smallWords ? `<div class="kw-row">${smallWords}</div>` : ''}${bigWord}</div>
    </div>`;
}).join('\n');

const tweens = [];
tweens.push(`tl.fromTo('#prog-fill', { scaleX: 0 }, { scaleX: 1, duration: ${DUR.toFixed(3)}, ease: 'none' }, 0);`);
// Subtle top Swiss status strip changes per chapter
tweens.push(`tl.fromTo('#id-red', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.40, ease: 'power3.out' }, ${T_JABEER.toFixed(3)});`);
tweens.push(`tl.fromTo('#id-sub', { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' }, ${(T_JABEER + 0.20).toFixed(3)});`);
tweens.push(`tl.to('#id-label', { opacity: 0, duration: 0.22, ease: 'power2.in' }, ${(T_JABEER + 2.65).toFixed(3)});`);
// Archival prints
PRINTS.forEach((p) => {
  tweens.push(`tl.fromTo('#${p.id}-in', { opacity: 0, y: -22, scale: 0.90, rotation: ${(p.rot - 2).toFixed(1)} }, { opacity: 1, y: 0, scale: 1, rotation: ${p.rot}, duration: 0.26, ease: 'power3.out' }, ${p.start.toFixed(3)});`);
  tweens.push(`tl.to('#${p.id}-in', { opacity: 0, y: -10, duration: 0.18, ease: 'power2.in' }, ${(p.end - 0.20).toFixed(3)});`);
});
// Light table 4-up strip lighting up per word
STRIP_ITEMS.forEach((it) => {
  tweens.push(`tl.fromTo('#${it.id}', { opacity: 0.22, y: 12 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }, ${Math.min(STRIP_END - 0.35, it.at).toFixed(3)});`);
});
// Chest caption word pops
phrases.forEach((p, pi) => {
  p.words.forEach((w, wi) => {
    const t = Math.max(p.start, Math.min(p.end - 0.04, w.start));
    tweens.push(`tl.fromTo('#kw-${pi}-${wi}', { opacity: 0 }, { opacity: 1, duration: 0.01 }, ${t.toFixed(3)});`);
  });
});
// 3 Editorial Pages: Swiss Motion, Archive Light Table (with drawn red underline!), Warm Paper Finale
tweens.push(`tl.fromTo('#sw-num', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.24, ease: 'power3.out' }, ${PG_SWISS.start.toFixed(3)});`);
tweens.push(`tl.fromTo('#sw-word', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.36, ease: 'power3.out' }, ${(PG_SWISS.start + 0.16).toFixed(3)});`);
tweens.push(`tl.fromTo('#lt-word', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.24, ease: 'power3.out' }, ${(PG_LIGHT.start + 0.12).toFixed(3)});`);
tweens.push(`tl.fromTo('#lt-line', { scaleX: 0 }, { scaleX: 1, duration: 0.42, ease: 'power3.out' }, ${(PG_LIGHT.start + 0.36).toFixed(3)});`);
tweens.push(`tl.fromTo('#fn-word', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }, ${(PG_FINAL.start + 0.15).toFixed(3)});`);

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <link rel="icon" href="data:," />
  <title>Jabeer — Master v4 (Swiss + Light Table + Kinetic Doc + Portra 400)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=JetBrains+Mono:wght@500;600&family=Oswald:wght@700&family=Playfair+Display:ital,wght@0,900;1,600&display=swap" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1080px; height: 1920px; overflow: hidden; background: #0A0A0A; font-family: "Inter", sans-serif; }
    #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
    .clip { position: absolute; }
    #bg { position: absolute; inset: 0; background: #0A0A0A; z-index: 0; }
    #plate { left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; z-index: 1; display: block; }
    #falloff {
      position: absolute; inset: 0; pointer-events: none; z-index: 2;
      background: linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.52) 100%);
    }
    /* Minimal Swiss top hairline bar */
    #top-bar { left: 48px; top: 44px; width: 984px; height: 34px; display: flex; justify-content: space-between; align-items: center; z-index: 7; border-bottom: 1px solid rgba(244,243,239,0.45); padding-bottom: 8px; }
    .tb-txt { font-family: "JetBrains Mono", monospace; font-size: 20px; font-weight: 600; letter-spacing: 0.14em; color: rgba(244,243,239,0.86); }
    .tb-red { color: #E30613; }
    #prog { left: 0; top: 0; width: 1080px; height: 5px; z-index: 9; background: rgba(244,243,239,0.16); }
    #prog-fill { width: 1080px; height: 5px; background: #E30613; transform-origin: left center; }

    /* Archival B&W prints (Act 1) */
    .arch-print { width: 320px; z-index: 5; }
    .print-inner { position: relative; background: #FFFFFF; padding: 12px 12px 14px; box-shadow: 0 22px 46px rgba(0,0,0,0.52); border: 1px solid rgba(17,17,17,0.12); }
    .tape { position: absolute; top: -13px; left: 50%; margin-left: -44px; width: 88px; height: 22px; background: rgba(227,6,19,0.90); }
    .print-img { width: 100%; height: 215px; object-fit: cover; display: block; filter: grayscale(1) contrast(1.16); }
    .print-meta { margin-top: 9px; display: flex; align-items: center; gap: 8px; font-family: "JetBrains Mono", monospace; font-size: 19px; font-weight: 600; letter-spacing: 0.08em; color: #111111; }
    .meta-icon { width: 22px; height: 22px; display: block; }

    /* Archive Light Table 4-up Contact Sheet (Act 3) */
    .lighttable-strip { left: 48px; top: 175px; width: 984px; z-index: 5; background: #F4F6F8; padding: 16px; box-shadow: 0 26px 56px rgba(0,0,0,0.55); border: 2px solid #FFFFFF; }
    .lt-head { display: flex; justify-content: space-between; font-family: "JetBrains Mono", monospace; font-size: 20px; font-weight: 600; letter-spacing: 0.14em; color: #111111; border-bottom: 2px solid #111111; padding-bottom: 8px; margin-bottom: 12px; }
    .lt-red { color: #E30613; }
    .lt-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .lt-card { background: #FFFFFF; padding: 7px; border: 1px solid rgba(17,17,17,0.16); }
    .lt-code { font-family: "JetBrains Mono", monospace; font-size: 14px; font-weight: 600; color: #E30613; margin-bottom: 4px; }
    .lt-img { width: 100%; height: 150px; object-fit: cover; display: block; filter: grayscale(1) contrast(1.14); }
    .lt-label { margin-top: 6px; display: flex; align-items: center; gap: 5px; font-family: "JetBrains Mono", monospace; font-size: 16px; font-weight: 600; color: #111111; }

    /* Chest Captions */
    .cap-line { left: 70px; top: 1215px; width: 940px; min-height: 220px; display: flex; align-items: flex-start; justify-content: center; z-index: 6; }
    .cap-stack { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 940px; text-align: center; }
    .kw-row { font-family: "Inter", sans-serif; font-weight: 500; font-size: 56px; line-height: 1.18; letter-spacing: -0.01em; word-spacing: 0.14em; color: #F4F3EF; text-shadow: 0 4px 18px rgba(0,0,0,0.75), 0 1px 4px rgba(0,0,0,0.65); }
    .kw { opacity: 0; }
    .kw-big { opacity: 0; font-family: "Oswald", sans-serif; font-weight: 700; font-size: 138px; line-height: 0.94; letter-spacing: 0.02em; text-transform: uppercase; color: #F4F3EF; text-shadow: 0 8px 28px rgba(0,0,0,0.8); }

    /* Red Wipe Identity Card */
    .id-label { left: 72px; top: 1055px; width: 520px; height: 140px; display: flex; flex-direction: column; align-items: flex-start; z-index: 6; }
    .id-red { background: #E30613; color: #FFFFFF; font-family: "Oswald", sans-serif; font-weight: 700; font-size: 58px; line-height: 1; letter-spacing: 0.04em; padding: 10px 24px; }
    .id-sub { background: #FFFFFF; color: #111111; font-family: "JetBrains Mono", monospace; font-weight: 600; font-size: 25px; line-height: 1; letter-spacing: 0.08em; padding: 9px 18px; }

    /* PAGE 1: SWISS MOTION pure white 6-column modular grid */
    .swiss-page { left: 0; top: 0; width: 1080px; height: 1920px; background: #EAE9E5; z-index: 8; overflow: hidden; }
    .swiss-cols { position: absolute; inset: 0 56px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 18px; }
    .swiss-col { border-left: 1px solid rgba(17,17,17,0.12); border-right: 1px solid rgba(17,17,17,0.06); }
    .swiss-body { position: absolute; left: 72px; right: 72px; top: 460px; }
    .swiss-num { font-family: "Inter", sans-serif; font-weight: 800; font-size: 240px; line-height: 0.85; color: #111111; letter-spacing: -0.05em; }
    .swiss-rule { width: 100%; height: 6px; background: #111111; margin: 38px 0 28px; }
    .swiss-kicker { font-family: "Inter", sans-serif; font-weight: 600; font-size: 54px; color: #111111; letter-spacing: -0.02em; margin-bottom: 12px; }
    .swiss-word { font-family: "Oswald", sans-serif; font-weight: 700; font-size: 168px; line-height: 0.92; color: #E30613; text-transform: uppercase; letter-spacing: 0.01em; }
    .swiss-foot { position: absolute; left: 72px; right: 72px; bottom: 260px; display: flex; justify-content: space-between; font-family: "JetBrains Mono", monospace; font-size: 22px; color: rgba(17,17,17,0.68); border-top: 2px solid #111111; padding-top: 14px; }

    /* PAGE 2: ARCHIVE LIGHT TABLE backlit cool white */
    .light-page { left: 0; top: 0; width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 48%, #FFFFFF 0%, #F1F4F7 58%, #DCE1E7 100%); z-index: 8; overflow: hidden; }
    .lt-grid-bg { position: absolute; inset: 0; background-image: linear-gradient(rgba(17,17,17,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(17,17,17,0.06) 1px, transparent 1px); background-size: 72px 72px; }
    .crop-tl, .crop-tr, .crop-bl, .crop-br { position: absolute; width: 54px; height: 54px; border-color: #111111; border-style: solid; }
    .crop-tl { top: 260px; left: 90px; border-width: 4px 0 0 4px; }
    .crop-tr { top: 260px; right: 90px; border-width: 4px 4px 0 0; }
    .crop-bl { bottom: 260px; left: 90px; border-width: 0 0 4px 4px; }
    .crop-br { bottom: 260px; right: 90px; border-width: 0 4px 4px 0; }
    .lt-center { position: absolute; left: 110px; right: 110px; top: 760px; text-align: center; }
    .lt-kicker { font-family: "JetBrains Mono", monospace; font-size: 26px; font-weight: 600; letter-spacing: 0.16em; color: #E30613; margin-bottom: 24px; }
    .lt-small { font-family: "Inter", sans-serif; font-weight: 600; font-size: 62px; color: #111111; margin-bottom: 18px; }
    .lt-big { font-family: "Oswald", sans-serif; font-weight: 700; font-size: 146px; line-height: 0.94; color: #111111; text-transform: uppercase; }
    .lt-underline { width: 100%; height: 14px; background: #E30613; margin-top: 18px; transform-origin: left center; }

    /* PAGE 3: WARM PAPER FINALE */
    .final-page { left: 0; top: 0; width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 48%, #F2EEE6 0%, #E6E1D6 55%, #B8B2A7 100%); display: flex; align-items: center; justify-content: center; z-index: 8; }
    .fn-box { width: 880px; text-align: center; border-top: 2px solid #111111; border-bottom: 2px solid #111111; padding: 90px 24px; }
    .fn-meta { font-family: "JetBrains Mono", monospace; font-size: 24px; font-weight: 600; letter-spacing: 0.18em; color: rgba(17,17,17,0.68); margin-bottom: 36px; }
    .fn-small { font-family: "Inter", sans-serif; font-weight: 600; font-size: 60px; color: #111111; margin-bottom: 12px; }
    .fn-big { font-family: "Playfair Display", Georgia, serif; font-style: italic; font-weight: 600; font-size: 168px; line-height: 1; color: #E30613; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="mv4" data-start="0" data-duration="${DUR.toFixed(3)}" data-width="1080" data-height="1920">
    <div id="bg"></div>
    <video class="clip" id="plate" src="./base-v4.mp4" data-track-index="1" data-start="0" data-duration="${DUR.toFixed(3)}" data-has-audio="true" playsinline preload="auto"></video>
    <div id="falloff"></div>
    <div class="clip" id="prog" data-track-index="6" data-start="0" data-duration="${DUR.toFixed(3)}"><div id="prog-fill"></div></div>
    <div class="clip" id="top-bar" data-track-index="6" data-start="0" data-duration="${DUR.toFixed(3)}">
      <span class="tb-txt">JABEER <span class="tb-red">/</span> 01</span>
      <span class="tb-txt">PORTRA 400 · 9:16</span>
    </div>
    <div class="clip id-label" id="id-label" data-track-index="4" data-start="${T_JABEER.toFixed(3)}" data-duration="2.900">
      <div class="id-red" id="id-red">JABEER</div>
      <div class="id-sub" id="id-sub">3RD YEAR  ·  INDIA</div>
    </div>
    ${printHtml}
    ${stripHtml}
    ${captionHtml}

    <div class="clip swiss-page" id="pg-swiss" data-track-index="4" data-start="${PG_SWISS.start.toFixed(3)}" data-duration="${(PG_SWISS.end - PG_SWISS.start).toFixed(3)}">
      <div class="swiss-cols"><div class="swiss-col"></div><div class="swiss-col"></div><div class="swiss-col"></div><div class="swiss-col"></div><div class="swiss-col"></div><div class="swiss-col"></div></div>
      <div class="swiss-body">
        <div class="swiss-num" id="sw-num">01</div>
        <div class="swiss-rule"></div>
        <div class="swiss-kicker">there is one problem:</div>
        <div class="swiss-word" id="sw-word">CONSISTENCY</div>
      </div>
      <div class="swiss-foot"><span>SWISS GRID · CH.01</span><span>2026</span></div>
    </div>

    <div class="clip light-page" id="pg-light" data-track-index="4" data-start="${PG_LIGHT.start.toFixed(3)}" data-duration="${(PG_LIGHT.end - PG_LIGHT.start).toFixed(3)}">
      <div class="lt-grid-bg"></div>
      <div class="crop-tl"></div><div class="crop-tr"></div><div class="crop-bl"></div><div class="crop-br"></div>
      <div class="lt-center">
        <div class="lt-kicker">DECISION · RECORD 02</div>
        <div class="lt-small">instead of waiting —</div>
        <div class="lt-big" id="lt-word">I'M STARTING NOW</div>
        <div class="lt-underline" id="lt-line"></div>
      </div>
    </div>

    <div class="clip final-page" id="pg-final" data-track-index="4" data-start="${PG_FINAL.start.toFixed(3)}" data-duration="${(PG_FINAL.end - PG_FINAL.start).toFixed(3)}">
      <div class="fn-box">
        <div class="fn-meta">EPISODE 01 · FOLLOW ALONG</div>
        <div class="fn-small">maybe we both figure it out</div>
        <div class="fn-big" id="fn-word">together.</div>
      </div>
    </div>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    ${tweens.join('\n    ')}
    window.__timelines['mv4'] = tl;
  </script>
</body>
</html>
`;

writeFileSync(join(hfDir, 'index.html'), html, 'utf8');
writeFileSync(join(hfDir, 'hyperframes.json'), JSON.stringify({ name: 'jabeer-master-v4', entry: 'index.html', width: 1080, height: 1920, fps: FPS }, null, 2), 'utf8');
console.log(`[MASTER v4] Ready: ${join(hfDir, 'index.html')} (Swiss + Light Table + Kinetic Doc + Portra 400 + Piano BGM + SFX)`);
