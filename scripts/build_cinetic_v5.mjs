#!/usr/bin/env node
/**
 * CINETIC v5 MASTER — Fuses ALL verified skills into one 52.5s vertical 9:16 showreel:
 *   1. cinetic (MIT):           Type-through opening aperture, Moving Bands (5 staggered cols),
 *                               Open-a-Seam reveal, Hold-the-Edge dual-layer crimson wipe,
 *                               real RMS 64-bar audio waveform scrubber, letter-by-letter stagger.
 *   2. video-shotcraft (Apache): R1 (>=1s holds), R2 (card-deck acceleration), R4 (<=3 whole-frame
 *                               punch-ins), Q4 (single clipped card sheen), Q11 (phone-sized type),
 *                               S2 (tiered dual-sample SFX gains), S4 (riser -> boom -> settle).
 *   3. archify / explainer-video: Animated SVG stroke-dashoffset connector path (01->02->03->04).
 *   4. ReelPress core:          Portra 400 skin-safe grade, real Openverse B&W photos, Lucide SVGs,
 *                               zero smiling emojis, zero grey caption boxes, -14 LUFS loudness.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dataPath = resolve('D:/reel-skills/work/jabeer/reel-data.json');
const wavePath = resolve('D:/reel-skills/work/jabeer/waveform-64.json');
const srcAssets = resolve('D:/reel-skills/work/assets');
const v4Plate = resolve('D:/reel-skills/work/jabeer-v4/hf/base-v4.mp4');
const sfxDir = 'D:/reel-skills/skills/ghost-editor/library/sfx';
const bgmFile = 'D:/reel-skills/skills/agent-video-editor/skills/editing-videos/library/music/music-emotional-piano-loop.mp3';
const outDir = resolve('D:/reel-skills/work/jabeer-v5');
const hfDir = join(outDir, 'hf');
const dstAssets = join(hfDir, 'assets');
const ffBin = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
mkdirSync(dstAssets, { recursive: true });

for (const name of ['study-book.jpg', 'cricket.jpg', 'laptop.jpg', 'gym.jpg', 'book.svg', 'code.svg', 'camera.svg', 'trophy.svg', 'dumbbell.svg']) {
  const from = join(srcAssets, name);
  if (existsSync(from)) copyFileSync(from, join(dstAssets, name));
}
const camSrc = join(srcAssets, 'camera.jpg');
const camDst = join(dstAssets, 'camera.jpg');
if (existsSync(camSrc) && !existsSync(camDst)) {
  const r = spawnSync(ffBin, ['-y', '-hide_banner', '-loglevel', 'error', '-i', camSrc, '-vf', 'scale=960:-2', '-q:v', '4', camDst]);
  if (r.status !== 0) copyFileSync(camSrc, camDst);
}

const raw = JSON.parse(readFileSync(dataPath, 'utf8'));
const waveform = JSON.parse(readFileSync(wavePath, 'utf8'));
const SRC_START = 2.6;
const SRC_END = 55.1;
const DUR = Number((SRC_END - SRC_START).toFixed(3)); // 52.5s
const FPS = 25;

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

const PG_SWISS = { start: Math.max(13.1, Number((T_CONSISTENCY - 0.65).toFixed(3))), end: Math.min(16.25, Number((T_CONSISTENCY + 1.45).toFixed(3))) };
const PG_LIGHT = { start: Math.max(35.8, Number((T_STARTING - 0.45).toFixed(3))), end: Math.min(39.0, Number((T_STARTING + 1.35).toFixed(3))) };
const PG_FINAL = { start: Math.max(50.25, Number((T_TOGETHER - 0.45).toFixed(3))), end: DUR };
const PAGES = [PG_SWISS, PG_LIGHT, PG_FINAL];
const insidePage = (t) => PAGES.some((p) => t >= p.start - 0.08 && t <= p.end + 0.05);

// Fast stream-copy video from already-graded Portra-400 v4 plate + upgraded tiered video-shotcraft SFX!
const baseVideo = join(hfDir, 'base-v5.mp4');
{
  const sfx = [
    // Opening aperture hit
    { file: 'cc0-whoosh-reverse.wav', at: 0.05, vol: 0.22 },
    // Name reveal card
    { file: 'cc0-paper-flip.wav', at: T_JABEER - 0.08, vol: 0.26 },
    // 4-card deal sequence with tiered volume decay (video-shotcraft Rule S2!)
    { file: 'cc0-paper-flip.wav', at: T_TECH, vol: 0.24 },
    { file: 'cc0-paper-riffle.wav', at: T_CONTENT, vol: 0.20 },
    { file: 'cc0-paper-flip.wav', at: T_CRICKET, vol: 0.17 },
    { file: 'cc0-paper-riffle.wav', at: T_FITNESS, vol: 0.14 },
    // Swiss Moving Bands: riser -> boom -> settle (video-shotcraft Rule S4!)
    { file: 'cc0-riser-short.wav', at: Math.max(0, PG_SWISS.start - 0.65), vol: 0.22 },
    { file: 'cc0-deep-boom.wav', at: PG_SWISS.start + 0.12, vol: 0.20 },
    // Seam open exit
    { file: 'cc0-whoosh-reverse.wav', at: PG_SWISS.end - 0.35, vol: 0.20 },
    // Light table Hold-the-Edge crimson wipe
    { file: 'cc0-swell-short.wav', at: PG_LIGHT.start - 0.45, vol: 0.22 },
    { file: 'cc0-dark-sting.wav', at: PG_LIGHT.start + 0.25, vol: 0.18 },
    // Archify SVG connector pops
    { file: 'cc0-paper-flip.wav', at: T_STUDIES2, vol: 0.18 },
    { file: 'cc0-paper-flip.wav', at: T_CRICKET2, vol: 0.15 },
    { file: 'cc0-paper-flip.wav', at: T_CONTENT2, vol: 0.13 },
    { file: 'cc0-paper-flip.wav', at: T_PHYSIQUE2, vol: 0.11 },
    // Finale piano sting
    { file: 'cc0-piano-sting.wav', at: PG_FINAL.start, vol: 0.26 },
  ];

  const inputs = ['-i', v4Plate];
  // Use raw voice from original source so we don't double-layer old SFX
  const origInputs = ['-i', raw.source];
  const aParts = [`[1:a]atrim=start=${SRC_START}:end=${SRC_END},asetpts=PTS-STARTPTS,highpass=f=70,volume=1.0[voice]`];
  const mix = ['[voice]'];
  let idx = 2;
  for (const ev of sfx) {
    const ms = Math.max(0, Math.round(ev.at * 1000));
    origInputs.push('-i', join(sfxDir, ev.file));
    aParts.push(`[${idx}:a]aresample=48000,volume=${ev.vol},adelay=${ms}|${ms}[s${idx}]`);
    mix.push(`[s${idx}]`);
    idx++;
  }
  if (existsSync(bgmFile)) {
    origInputs.push('-i', bgmFile);
    aParts.push(`[${idx}:a]aresample=48000,aloop=loop=-1:size=2e+09,atrim=0:${DUR},afade=t=in:st=0:d=1.0,afade=t=out:st=${(DUR - 2.0).toFixed(2)}:d=2.0,volume=0.12[bgm]`);
    mix.push('[bgm]');
    idx++;
  }
  const aFilter = `${aParts.join(';')};${mix.join('')}amix=inputs=${mix.length}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11[aout]`;

  const ff = spawnSync(ffBin, [
    '-y', '-hide_banner', '-loglevel', 'error',
    ...inputs, ...origInputs,
    '-filter_complex', aFilter,
    '-map', '0:v:0', '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
    baseVideo,
  ], { stdio: 'inherit' });
  if (ff.status !== 0) throw new Error('ffmpeg audio remux failed');
}

const PRINTS = [
  { id: 'pr-tech', start: T_TECH, end: Math.max(T_TECH + 1.5, T_CRICKET + 0.1), img: 'laptop.jpg', icon: 'code.svg', tag: 'ARC-01 · TECH', pos: 'left:54px;top:210px;', fromX: -260, rot: -2.4 },
  { id: 'pr-content', start: T_CONTENT, end: Math.max(T_CONTENT + 1.5, T_FITNESS + 0.1), img: 'camera.jpg', icon: 'camera.svg', tag: 'ARC-02 · CONTENT', pos: 'right:54px;top:220px;', fromX: 260, rot: 2.2 },
  { id: 'pr-cricket', start: T_CRICKET, end: Math.max(T_CRICKET + 1.7, T_FITNESS + 1.0), img: 'cricket.jpg', icon: 'trophy.svg', tag: 'ARC-03 · CRICKET', pos: 'left:54px;top:215px;', fromX: -260, rot: 1.8 },
  { id: 'pr-fitness', start: T_FITNESS, end: Math.max(T_FITNESS + 1.6, PG_SWISS.start - 0.18), img: 'gym.jpg', icon: 'dumbbell.svg', tag: 'ARC-04 · FITNESS', pos: 'right:54px;top:210px;', fromX: 260, rot: -2.0 },
];

const STRIP_START = Math.max(PG_LIGHT.end + 0.08, T_STUDIES2 - 0.25);
const STRIP_END = Math.min(44.5, Math.max(T_PHYSIQUE2 + 1.7, STRIP_START + 3.8));
const STRIP_ITEMS = [
  { id: 'st-0', img: 'study-book.jpg', icon: 'book.svg', code: '01', label: 'STUDIES', at: Math.max(STRIP_START, T_STUDIES2) },
  { id: 'st-1', img: 'cricket.jpg', icon: 'trophy.svg', code: '02', label: 'CRICKET', at: Math.max(STRIP_START + 0.35, T_CRICKET2) },
  { id: 'st-2', img: 'camera.jpg', icon: 'camera.svg', code: '03', label: 'CONTENT', at: Math.max(STRIP_START + 0.7, T_CONTENT2) },
  { id: 'st-3', img: 'gym.jpg', icon: 'dumbbell.svg', code: '04', label: 'PHYSIQUE', at: Math.max(STRIP_START + 1.05, T_PHYSIQUE2) },
];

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
    if (group.map((g) => g.text).join(' ').length + 1 + next.text.length > 29) break;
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
const letterSpans = (word, prefix) => [...word].map((ch, i) => `<span class="ltr" id="${prefix}-${i}">${esc(ch)}</span>`).join('');

// Real measured 64-bar audio waveform SVG (background muted + foreground red swept by clipPath)
const makeBars = (fill) => waveform.map((v, i) => {
  const h = Math.round(6 + v * 28);
  const y = 36 - h;
  return `<rect x="${i * 15}" y="${y}" width="8" height="${h}" rx="2" fill="${fill}" />`;
}).join('');

const waveSvg = `
  <svg class="wf-svg" viewBox="0 0 960 38" width="960" height="38" xmlns="http://www.w3.org/2000/svg">${makeBars('rgba(244,243,239,0.28)')}</svg>
  <div class="wf-mask" id="wf-mask">
    <svg class="wf-svg" viewBox="0 0 960 38" width="960" height="38" xmlns="http://www.w3.org/2000/svg">${makeBars('#E30613')}</svg>
  </div>`;

const printHtml = PRINTS.map((p) => `
    <div class="clip arch-print" id="${p.id}" data-track-index="5" data-start="${p.start.toFixed(3)}" data-duration="${(p.end - p.start).toFixed(3)}" style="${p.pos}">
      <div class="print-inner" id="${p.id}-in">
        <div class="tape"></div>
        <div class="print-img-box">
          <img class="print-img" src="./assets/${p.img}" alt="${esc(p.tag)}" />
          <div class="sheen" id="${p.id}-sh"></div>
        </div>
        <div class="print-meta"><img class="meta-icon" src="./assets/${p.icon}" alt="" /><span>${esc(p.tag)}</span></div>
      </div>
    </div>`).join('\n');

const stripHtml = `
    <div class="clip lighttable-strip" id="lt-strip" data-track-index="5" data-start="${STRIP_START.toFixed(3)}" data-duration="${(STRIP_END - STRIP_START).toFixed(3)}">
      <div class="lt-head"><span>SYSTEM MAP · 01 → 04</span><span class="lt-red">LIVE</span></div>
      <div class="lt-grid">
        ${STRIP_ITEMS.map((it) => `
          <div class="lt-card" id="${it.id}">
            <div class="lt-code">${it.code}</div>
            <img class="lt-img" src="./assets/${it.img}" alt="${esc(it.label)}" />
            <div class="lt-label"><img class="meta-icon" src="./assets/${it.icon}" alt="" /><span>${it.label}</span></div>
          </div>`).join('')}
      </div>
      <svg class="flow-svg" viewBox="0 0 948 34" width="948" height="34" xmlns="http://www.w3.org/2000/svg">
        <line x1="114" y1="17" x2="834" y2="17" stroke="rgba(17,17,17,0.18)" stroke-width="4" stroke-linecap="round"/>
        <line id="flow-line" x1="114" y1="17" x2="834" y2="17" stroke="#E30613" stroke-width="5" stroke-linecap="round" stroke-dasharray="720" stroke-dashoffset="720"/>
        <circle class="f-node" id="fn-0" cx="114" cy="17" r="9" fill="#111111"/>
        <circle class="f-node" id="fn-1" cx="354" cy="17" r="9" fill="#111111"/>
        <circle class="f-node" id="fn-2" cx="594" cy="17" r="9" fill="#111111"/>
        <circle class="f-node" id="fn-3" cx="834" cy="17" r="9" fill="#111111"/>
      </svg>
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
// 1. Real audio waveform sweep (cinetic single clock)
tweens.push(`tl.fromTo('#wf-mask', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: ${DUR.toFixed(3)}, ease: 'none' }, 0);`);

// 2. cinetic Type-through-footage aperture opener (0 -> 1.15s)
tweens.push(`tl.fromTo('#open-top', { yPercent: 0 }, { yPercent: -102, duration: 0.62, ease: 'power4.inOut' }, 0.55);`);
tweens.push(`tl.fromTo('#open-bot', { yPercent: 0 }, { yPercent: 102, duration: 0.62, ease: 'power4.inOut' }, 0.55);`);
tweens.push(`tl.fromTo('#open-word', { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.30, ease: 'power3.out' }, 0.05);`);
tweens.push(`tl.to('#open-word', { opacity: 0, scale: 1.18, duration: 0.25, ease: 'power2.in' }, 0.50);`);

// 3. Whole-frame restrained punch-ins (video-shotcraft R4: <=3 total hits!)
tweens.push(`tl.fromTo('#plate', { scale: 1 }, { scale: 1.06, duration: 0.45, ease: 'power3.out' }, ${T_JABEER.toFixed(3)});`);
tweens.push(`tl.to('#plate', { scale: 1, duration: 0.70, ease: 'power2.inOut' }, ${(T_JABEER + 1.8).toFixed(3)});`);
tweens.push(`tl.to('#plate', { scale: 1.07, duration: 0.45, ease: 'power3.out' }, ${(PG_SWISS.end - 0.1).toFixed(3)});`);
tweens.push(`tl.to('#plate', { scale: 1, duration: 0.90, ease: 'power2.inOut' }, ${(PG_SWISS.end + 2.6).toFixed(3)});`);
tweens.push(`tl.to('#plate', { scale: 1.06, duration: 0.45, ease: 'power3.out' }, ${PG_LIGHT.end.toFixed(3)});`);

// 4. cinetic per-letter stagger identity card (JABEER)
tweens.push(`tl.fromTo('#id-red', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.34, ease: 'power3.out' }, ${T_JABEER.toFixed(3)});`);
[...'JABEER'].forEach((_, li) => {
  tweens.push(`tl.fromTo('#jb-${li}', { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, ${(T_JABEER + 0.06 + li * 0.045).toFixed(3)});`);
});
tweens.push(`tl.fromTo('#id-sub', { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.26, ease: 'power2.out' }, ${(T_JABEER + 0.36).toFixed(3)});`);
tweens.push(`tl.to('#id-label', { opacity: 0, x: -24, duration: 0.24, ease: 'power2.in' }, ${(T_JABEER + 2.62).toFixed(3)});`);

// 5. video-shotcraft card-deck deal + single clipped specular sheen (Q4!)
PRINTS.forEach((p, idx) => {
  const durDeal = Math.max(0.20, 0.30 - idx * 0.025); // accelerating feel
  tweens.push(`tl.fromTo('#${p.id}-in', { opacity: 0, x: ${p.fromX}, y: -28, scale: 0.88, rotation: ${(p.rot * 2.2).toFixed(1)} }, { opacity: 1, x: 0, y: 0, scale: 1, rotation: ${p.rot}, duration: ${durDeal.toFixed(3)}, ease: 'power3.out' }, ${p.start.toFixed(3)});`);
  tweens.push(`tl.fromTo('#${p.id}-sh', { xPercent: -120 }, { xPercent: 180, duration: 0.42, ease: 'power2.out' }, ${(p.start + 0.16).toFixed(3)});`);
  tweens.push(`tl.to('#${p.id}-in', { opacity: 0, y: -16, scale: 0.94, duration: 0.18, ease: 'power2.in' }, ${(p.end - 0.20).toFixed(3)});`);
});

// 6. cinetic Moving Bands (5 staggered Swiss columns) + per-letter CONSISTENCY + Open-a-Seam exit!
const bandOrder = [0.16, 0.0, 0.11, 0.05, 0.21];
bandOrder.forEach((delay, bi) => {
  tweens.push(`tl.fromTo('#sb-${bi}', { yPercent: -102 }, { yPercent: 0, duration: 0.34, ease: 'power4.out' }, ${(PG_SWISS.start + delay).toFixed(3)});`);
});
tweens.push(`tl.fromTo('#sw-num', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, ${(PG_SWISS.start + 0.28).toFixed(3)});`);
tweens.push(`tl.fromTo('#sw-rule', { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: 'power3.out' }, ${(PG_SWISS.start + 0.36).toFixed(3)});`);
[...'CONSISTENCY'].forEach((_, li) => {
  tweens.push(`tl.fromTo('#co-${li}', { y: 54, opacity: 0 }, { y: 0, opacity: 1, duration: 0.26, ease: 'power3.out' }, ${(PG_SWISS.start + 0.42 + li * 0.028).toFixed(3)});`);
});
// Seam exit (slide bands alternating up/down to tear open into live footage!)
bandOrder.forEach((_, bi) => {
  tweens.push(`tl.to('#sb-${bi}', { yPercent: ${bi % 2 === 0 ? -105 : 105}, duration: 0.34, ease: 'power4.inOut' }, ${(PG_SWISS.end - 0.36).toFixed(3)});`);
});
tweens.push(`tl.to('#sw-content', { opacity: 0, duration: 0.16 }, ${(PG_SWISS.end - 0.42).toFixed(3)});`);

// 7. cinetic Hold-the-Edge dual-layer wipe (black-on-white -> white-on-crimson on ONE clock!)
tweens.push(`tl.fromTo('#lt-base', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }, ${(PG_LIGHT.start + 0.08).toFixed(3)});`);
tweens.push(`tl.fromTo('#lt-crimson-layer', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.56, ease: 'power3.inOut' }, ${(PG_LIGHT.start + 0.34).toFixed(3)});`);
tweens.push(`tl.fromTo('#lt-edge-bar', { x: 0, opacity: 1 }, { x: 936, opacity: 1, duration: 0.56, ease: 'power3.inOut' }, ${(PG_LIGHT.start + 0.34).toFixed(3)});`);
tweens.push(`tl.to('#lt-edge-bar', { opacity: 0, duration: 0.12 }, ${(PG_LIGHT.start + 0.90).toFixed(3)});`);

// 8. archify / explainer-video live animated SVG connector line (01 -> 02 -> 03 -> 04)
STRIP_ITEMS.forEach((it, idx) => {
  const t = Math.min(STRIP_END - 0.35, it.at);
  tweens.push(`tl.fromTo('#${it.id}', { opacity: 0.20, y: 16 }, { opacity: 1, y: 0, duration: 0.24, ease: 'power3.out' }, ${t.toFixed(3)});`);
  tweens.push(`tl.to('#fn-${idx}', { attr: { fill: '#E30613', r: 12 }, duration: 0.18, ease: 'power2.out' }, ${t.toFixed(3)});`);
  if (idx > 0) {
    const dash = 720 - idx * 240;
    tweens.push(`tl.to('#flow-line', { strokeDashoffset: ${dash}, duration: 0.36, ease: 'power2.out' }, ${(t - 0.10).toFixed(3)});`);
  }
});

// 9. Chest caption word pops (video-shotcraft Q11 phone-readable scale)
phrases.forEach((p, pi) => {
  p.words.forEach((w, wi) => {
    const t = Math.max(p.start, Math.min(p.end - 0.04, w.start));
    tweens.push(`tl.fromTo('#kw-${pi}-${wi}', { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.08, ease: 'power2.out' }, ${t.toFixed(3)});`);
  });
});

// 10. Warm paper closing poster hold (>=1.2s breathing room per R1)
tweens.push(`tl.fromTo('#fn-word', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }, ${(PG_FINAL.start + 0.18).toFixed(3)});`);

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <link rel="icon" href="data:," />
  <title>Jabeer — Cinetic v5 Master (All Skills Combined)</title>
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
    #plate { left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; z-index: 1; display: block; transform-origin: 50% 42%; }
    #falloff { position: absolute; inset: 0; pointer-events: none; z-index: 2; background: linear-gradient(180deg, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0) 19%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.58) 100%); }

    /* Opening cinetic Seam Aperture */
    #opener { left: 0; top: 0; width: 1080px; height: 1920px; z-index: 10; pointer-events: none; }
    #open-top { position: absolute; left: 0; top: 0; width: 1080px; height: 960px; background: #EAE9E5; border-bottom: 4px solid #E30613; }
    #open-bot { position: absolute; left: 0; top: 960px; width: 1080px; height: 960px; background: #EAE9E5; border-top: 4px solid #E30613; }
    #open-word { position: absolute; left: 0; top: 820px; width: 1080px; text-align: center; font-family: "Oswald", sans-serif; font-weight: 700; font-size: 184px; line-height: 1; letter-spacing: 0.04em; color: #111111; }
    #open-word span { color: #E30613; }

    /* Live RMS 64-bar audio waveform scrubber */
    #wf-wrap { left: 60px; top: 44px; width: 960px; height: 84px; z-index: 7; }
    .wf-meta { display: flex; justify-content: space-between; font-family: "JetBrains Mono", monospace; font-size: 22px; font-weight: 600; letter-spacing: 0.14em; color: rgba(244,243,239,0.9); margin-bottom: 8px; }
    .wf-red { color: #E30613; }
    .wf-box { position: relative; width: 960px; height: 38px; }
    .wf-svg { display: block; width: 960px; height: 38px; }
    .wf-mask { position: absolute; left: 0; top: 0; width: 960px; height: 38px; overflow: hidden; }

    /* Letter stagger helper */
    .ltr { display: inline-block; }

    /* Archival B&W prints (video-shotcraft Q4 clipped sheen!) */
    .arch-print { width: 340px; z-index: 5; }
    .print-inner { position: relative; background: #FFFFFF; padding: 12px 12px 16px; box-shadow: 0 26px 52px rgba(0,0,0,0.58); border: 2px solid #111111; }
    .tape { position: absolute; top: -14px; left: 50%; margin-left: -46px; width: 92px; height: 22px; background: #E30613; }
    .print-img-box { position: relative; overflow: hidden; width: 100%; height: 226px; }
    .print-img { width: 100%; height: 226px; object-fit: cover; display: block; filter: grayscale(1) contrast(1.18); }
    .sheen { position: absolute; top: 0; left: 0; width: 65%; height: 100%; background: linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0) 100%); pointer-events: none; }
    .print-meta { margin-top: 10px; display: flex; align-items: center; gap: 8px; font-family: "JetBrains Mono", monospace; font-size: 20px; font-weight: 600; letter-spacing: 0.06em; color: #111111; }
    .meta-icon { width: 24px; height: 24px; display: block; }

    /* Archify / Explainer-Video Contact Sheet with Live SVG Flow Line */
    .lighttable-strip { left: 48px; top: 185px; width: 984px; z-index: 5; background: #F4F6F8; padding: 18px; box-shadow: 0 28px 60px rgba(0,0,0,0.6); border: 2px solid #111111; }
    .lt-head { display: flex; justify-content: space-between; font-family: "JetBrains Mono", monospace; font-size: 22px; font-weight: 600; letter-spacing: 0.14em; color: #111111; border-bottom: 2px solid #111111; padding-bottom: 8px; margin-bottom: 14px; }
    .lt-red { color: #E30613; }
    .lt-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .lt-card { background: #FFFFFF; padding: 7px; border: 1.5px solid #111111; }
    .lt-code { font-family: "JetBrains Mono", monospace; font-size: 16px; font-weight: 700; color: #E30613; margin-bottom: 4px; }
    .lt-img { width: 100%; height: 152px; object-fit: cover; display: block; filter: grayscale(1) contrast(1.16); }
    .lt-label { margin-top: 6px; display: flex; align-items: center; gap: 5px; font-family: "JetBrains Mono", monospace; font-size: 17px; font-weight: 700; color: #111111; }
    .flow-svg { display: block; width: 948px; height: 34px; margin-top: 10px; }

    /* Chest Captions (Q11 phone-readable!) */
    .cap-line { left: 60px; top: 1215px; width: 960px; min-height: 230px; display: flex; align-items: flex-start; justify-content: center; z-index: 6; }
    .cap-stack { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 960px; text-align: center; }
    .kw-row { font-family: "Inter", sans-serif; font-weight: 600; font-size: 58px; line-height: 1.18; letter-spacing: -0.01em; color: #F4F3EF; text-shadow: 0 5px 20px rgba(0,0,0,0.82), 0 1px 4px rgba(0,0,0,0.72); }
    .kw { display: inline-block; opacity: 0; margin: 0 4px; }
    .kw-big { opacity: 0; font-family: "Oswald", sans-serif; font-weight: 700; font-size: 146px; line-height: 0.94; letter-spacing: 0.02em; text-transform: uppercase; color: #F4F3EF; text-shadow: 0 8px 30px rgba(0,0,0,0.84); }

    /* Red Wipe Identity Card with per-letter stagger */
    .id-label { left: 64px; top: 1035px; width: 580px; height: 150px; display: flex; flex-direction: column; align-items: flex-start; z-index: 6; }
    .id-red { background: #E30613; color: #FFFFFF; font-family: "Oswald", sans-serif; font-weight: 700; font-size: 66px; line-height: 1; letter-spacing: 0.05em; padding: 10px 26px; overflow: hidden; }
    .id-sub { background: #FFFFFF; color: #111111; font-family: "JetBrains Mono", monospace; font-weight: 700; font-size: 26px; line-height: 1; letter-spacing: 0.08em; padding: 10px 20px; }

    /* PAGE 1: SWISS MOVING BANDS (5 staggered columns) */
    .swiss-page { left: 0; top: 0; width: 1080px; height: 1920px; z-index: 8; overflow: hidden; }
    .bands { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(5, 1fr); }
    .band { background: #EAE9E5; border-right: 1px solid rgba(17,17,17,0.14); border-bottom: 10px solid #E30613; }
    #sw-content { position: absolute; left: 72px; right: 72px; top: 455px; z-index: 2; }
    .swiss-num { font-size: 250px; font-weight: 800; line-height: 0.84; color: #111111; letter-spacing: -0.05em; }
    #sw-rule { width: 100%; height: 7px; background: #111111; margin: 38px 0 28px; transform-origin: left center; }
    .swiss-kicker { font-size: 56px; font-weight: 600; color: #111111; letter-spacing: -0.02em; margin-bottom: 14px; }
    .swiss-word { font-family: "Oswald", sans-serif; font-weight: 700; font-size: 158px; line-height: 0.94; color: #E30613; text-transform: uppercase; letter-spacing: 0.015em; }

    /* PAGE 2: HOLD-THE-EDGE DUAL-LAYER CRIMSON WIPE */
    .light-page { left: 0; top: 0; width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 48%, #FFFFFF 0%, #F1F4F7 58%, #DCE1E7 100%); z-index: 8; overflow: hidden; }
    .lt-grid-bg { position: absolute; inset: 0; background-image: linear-gradient(rgba(17,17,17,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(17,17,17,0.06) 1px, transparent 1px); background-size: 72px 72px; }
    .crop-tl, .crop-tr, .crop-bl, .crop-br { position: absolute; width: 56px; height: 56px; border-color: #111111; border-style: solid; }
    .crop-tl { top: 250px; left: 82px; border-width: 4px 0 0 4px; }
    .crop-tr { top: 250px; right: 82px; border-width: 4px 4px 0 0; }
    .crop-bl { bottom: 250px; left: 82px; border-width: 0 0 4px 4px; }
    .crop-br { bottom: 250px; right: 82px; border-width: 0 4px 4px 0; }
    .lt-stage { position: absolute; left: 72px; top: 690px; width: 936px; height: 420px; }
    .lt-layer { position: absolute; inset: 0; padding: 54px 36px; display: flex; flex-direction: column; justify-content: center; text-align: center; }
    #lt-white-layer { background: transparent; color: #111111; }
    #lt-crimson-layer { background: #E30613; color: #FFFFFF; }
    .lt-k { font-family: "JetBrains Mono", monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.16em; margin-bottom: 20px; }
    .lt-s { font-size: 54px; font-weight: 600; margin-bottom: 14px; }
    .lt-b { font-family: "Oswald", sans-serif; font-weight: 700; font-size: 132px; line-height: 0.94; text-transform: uppercase; }
    #lt-edge-bar { position: absolute; left: 0; top: 0; width: 10px; height: 420px; background: #111111; }

    /* PAGE 3: WARM PAPER FINALE */
    .final-page { left: 0; top: 0; width: 1080px; height: 1920px; background: radial-gradient(circle at 50% 48%, #F2EEE6 0%, #E6E1D6 55%, #B8B2A7 100%); display: flex; align-items: center; justify-content: center; z-index: 8; }
    .fn-box { width: 880px; text-align: center; border-top: 3px solid #111111; border-bottom: 3px solid #111111; padding: 94px 24px; }
    .fn-meta { font-family: "JetBrains Mono", monospace; font-size: 26px; font-weight: 700; letter-spacing: 0.18em; color: rgba(17,17,17,0.72); margin-bottom: 34px; }
    .fn-small { font-size: 60px; font-weight: 600; color: #111111; margin-bottom: 14px; }
    .fn-big { font-family: "Playfair Display", Georgia, serif; font-style: italic; font-weight: 600; font-size: 170px; line-height: 1; color: #E30613; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="cv5" data-start="0" data-duration="${DUR.toFixed(3)}" data-width="1080" data-height="1920">
    <div id="bg"></div>
    <video class="clip" id="plate" src="./base-v5.mp4" data-track-index="1" data-start="0" data-duration="${DUR.toFixed(3)}" data-has-audio="true" playsinline preload="auto"></video>
    <div id="falloff"></div>

    <div class="clip" id="wf-wrap" data-track-index="6" data-start="0" data-duration="${DUR.toFixed(3)}">
      <div class="wf-meta"><span>JABEER <span class="wf-red">/</span> CINETIC v5</span><span>PORTRA 400 · 9:16</span></div>
      <div class="wf-box">${waveSvg}</div>
    </div>

    <div class="clip id-label" id="id-label" data-track-index="4" data-start="${T_JABEER.toFixed(3)}" data-duration="2.900">
      <div class="id-red" id="id-red">${letterSpans('JABEER', 'jb')}</div>
      <div class="id-sub" id="id-sub">3RD YEAR · INDIA</div>
    </div>

    ${printHtml}
    ${stripHtml}
    ${captionHtml}

    <div class="clip swiss-page" id="pg-swiss" data-track-index="4" data-start="${PG_SWISS.start.toFixed(3)}" data-duration="${(PG_SWISS.end - PG_SWISS.start).toFixed(3)}">
      <div class="bands">
        <div class="band" id="sb-0"></div><div class="band" id="sb-1"></div><div class="band" id="sb-2"></div><div class="band" id="sb-3"></div><div class="band" id="sb-4"></div>
      </div>
      <div id="sw-content">
        <div class="swiss-num" id="sw-num">01</div>
        <div id="sw-rule"></div>
        <div class="swiss-kicker">there is one problem:</div>
        <div class="swiss-word">${letterSpans('CONSISTENCY', 'co')}</div>
      </div>
    </div>

    <div class="clip light-page" id="pg-light" data-track-index="4" data-start="${PG_LIGHT.start.toFixed(3)}" data-duration="${(PG_LIGHT.end - PG_LIGHT.start).toFixed(3)}">
      <div class="lt-grid-bg"></div>
      <div class="crop-tl"></div><div class="crop-tr"></div><div class="crop-bl"></div><div class="crop-br"></div>
      <div class="lt-stage" id="lt-base">
        <div class="lt-layer" id="lt-white-layer">
          <div class="lt-k" style="color:#E30613">DECISION · RECORD 02</div>
          <div class="lt-s">instead of waiting —</div>
          <div class="lt-b">I'M STARTING NOW</div>
        </div>
        <div class="lt-layer" id="lt-crimson-layer">
          <div class="lt-k" style="color:#FFFFFF">DECISION · RECORD 02</div>
          <div class="lt-s">instead of waiting —</div>
          <div class="lt-b">I'M STARTING NOW</div>
        </div>
        <div id="lt-edge-bar"></div>
      </div>
    </div>

    <div class="clip final-page" id="pg-final" data-track-index="4" data-start="${PG_FINAL.start.toFixed(3)}" data-duration="${(PG_FINAL.end - PG_FINAL.start).toFixed(3)}">
      <div class="fn-box">
        <div class="fn-meta">EPISODE 01 · REELPRESS × CINETIC</div>
        <div class="fn-small">maybe we both figure it out</div>
        <div class="fn-big" id="fn-word">together.</div>
      </div>
    </div>

    <div class="clip" id="opener" data-track-index="9" data-start="0" data-duration="1.250">
      <div id="open-top"></div>
      <div id="open-bot"></div>
      <div id="open-word">DAY <span>01</span></div>
    </div>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    ${tweens.join('\n    ')}
    window.__timelines['cv5'] = tl;
  </script>
</body>
</html>`;

writeFileSync(join(hfDir, 'index.html'), html, 'utf8');
writeFileSync(join(hfDir, 'hyperframes.json'), JSON.stringify({ name: 'jabeer-cinetic-v5', entry: 'index.html', width: 1080, height: 1920, fps: FPS }, null, 2), 'utf8');
console.log('[CINETIC v5] Ready:', join(hfDir, 'index.html'));
