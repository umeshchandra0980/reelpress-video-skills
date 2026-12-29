#!/usr/bin/env node
/**
 * Build 3 distinct vertical (1080x1920) editorial demos for ReelPress Showcase:
 *   1. swiss-grid        (14.0s, Editorial Crisp grade, 6-col white grid, #E30613 chapter numerals)
 *   2. newspaper-frontpage (13.5s, Warm Matte + B&W cutouts, cream newsprint masthead, #9E2A2B rule)
 *   3. monochrome-essay  (12.5s, Silver Noir B&W cinema grade, Playfair italic whisper subs, piano bed)
 *
 * Principles applied from video-shotcraft (Apache-2.0) & cinetic (MIT):
 *   - One hero motion arc per shot; landed headlines hold >= 0.8s so viewer can breathe
 *   - Zero smiling emojis, zero grey caption boxes, zero AI clipart
 *   - Skin-safe zero-GPU FFmpeg grades, CC0 SFX, -14 LUFS / -1.0 dBTP loudness normalization
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dataPath = resolve('D:/reel-skills/work/jabeer/reel-data.json');
const srcAssets = resolve('D:/reel-skills/work/assets');
const sfxDir = 'D:/reel-skills/skills/ghost-editor/library/sfx';
const bgmFile = 'D:/reel-skills/skills/agent-video-editor/skills/editing-videos/library/music/music-emotional-piano-loop.mp3';
const outRoot = resolve('D:/reel-skills/work/demos-v11');
mkdirSync(outRoot, { recursive: true });

const raw = JSON.parse(readFileSync(dataPath, 'utf8'));
const src = raw.source;
const FACE_X = 0.525;
const W = 1080;
const H = 1920;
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

function getWords(sStart, sEnd) {
  const out = [];
  for (const seg of raw.raw_segments || []) {
    for (const w of seg.words || []) {
      if (w.end < sStart || w.start > sEnd) continue;
      let txt = String(w.word || w.text || '').trim();
      if (!txt) continue;
      for (const [needle, a, b, repl] of FIX_WORDS) {
        if (txt === needle && w.start >= a && w.start <= b) { txt = repl; break; }
      }
      if (!txt) continue;
      out.push({
        text: txt,
        start: Math.max(0, Number((w.start - sStart).toFixed(3))),
        end: Math.min(sEnd - sStart, Number((w.end - sStart).toFixed(3))),
      });
    }
  }
  return out;
}

function groupPhrases(words, maxWords = 5, maxChars = 30) {
  const phrases = [];
  for (let i = 0; i < words.length; ) {
    const g = [words[i++]];
    while (i < words.length && g.length < maxWords) {
      const next = words[i];
      if (next.start - g[g.length - 1].end > 0.55) break;
      if (/[.?!]$/.test(g[g.length - 1].text)) break;
      if (g.map((x) => x.text).join(' ').length + 1 + next.text.length > maxChars) break;
      g.push(next);
      i++;
    }
    phrases.push({
      start: Number(g[0].start.toFixed(3)),
      end: Number((g[g.length - 1].end + 0.16).toFixed(3)),
      words: g,
    });
  }
  return phrases;
}

function copyAssets(dstDir) {
  mkdirSync(dstDir, { recursive: true });
  for (const name of ['study-book.jpg', 'cricket.jpg', 'laptop.jpg', 'gym.jpg', 'book.svg', 'code.svg', 'camera.svg', 'trophy.svg', 'dumbbell.svg']) {
    const from = join(srcAssets, name);
    if (existsSync(from)) copyFileSync(from, join(dstDir, name));
  }
  const camSrc = join(srcAssets, 'camera.jpg');
  const camDst = join(dstDir, 'camera.jpg');
  if (existsSync(camSrc) && !existsSync(camDst)) {
    const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', camSrc, '-vf', 'scale=720:-2', '-q:v', '4', camDst]);
    if (r.status !== 0) copyFileSync(camSrc, camDst);
  }
}

function buildBasePlate(outMp4, sStart, sEnd, vGrade, sfxEvents = [], useBgm = true, cropW = 1080, cropH = 1920) {
  const dur = Number((sEnd - sStart).toFixed(3));
  const cropBaseX = `max(0,min(iw-${cropW},iw*${FACE_X.toFixed(3)}-${cropW / 2}))`;
  const vFilter =
    `[0:v]trim=start=${sStart}:end=${sEnd},setpts=PTS-STARTPTS,` +
    `scale=-2:${cropH}:flags=lanczos,crop=${cropW}:${cropH}:'${cropBaseX}':(ih-${cropH})/2,` +
    `${vGrade},fps=${FPS},setsar=1,format=yuv420p[vout]`;

  const inputs = ['-i', src];
  const aParts = [`[0:a]atrim=start=${sStart}:end=${sEnd},asetpts=PTS-STARTPTS,highpass=f=70,volume=1.0[voice]`];
  const mixLabels = ['[voice]'];
  let idx = 1;
  for (const ev of sfxEvents) {
    const ms = Math.max(0, Math.round(ev.at * 1000));
    inputs.push('-i', join(sfxDir, ev.file));
    aParts.push(`[${idx}:a]aresample=48000,volume=${ev.vol},adelay=${ms}|${ms}[s${idx}]`);
    mixLabels.push(`[s${idx}]`);
    idx++;
  }
  if (useBgm && existsSync(bgmFile)) {
    inputs.push('-i', bgmFile);
    aParts.push(`[${idx}:a]aresample=48000,aloop=loop=-1:size=2e+09,atrim=0:${dur},afade=t=in:st=0:d=0.9,afade=t=out:st=${Math.max(0.5, dur - 1.6).toFixed(2)}:d=1.6,volume=0.14[bgm]`);
    mixLabels.push('[bgm]');
    idx++;
  }
  const aFilter = `${aParts.join(';')};${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11[aout]`;

  const ff = spawnSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    ...inputs,
    '-filter_complex', `${vFilter};${aFilter}`,
    '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-g', '25', '-keyint_min', '25',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart',
    outMp4,
  ], { stdio: 'inherit' });
  if (ff.status !== 0) throw new Error(`ffmpeg failed for ${outMp4}`);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=JetBrains+Mono:wght@500;600&family=Oswald:wght@700&family=Playfair+Display:ital,wght@0,700;0,900;1,500;1,600&display=swap" rel="stylesheet"><script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>`;

const only = process.argv[2] || 'all';

// =========================================================
// DEMO 1: SWISS GRID (14.0s)
// =========================================================
if (only === 'all' || only === 'swiss') {
  const dir = join(outRoot, 'swiss-grid');
  const assets = join(dir, 'assets');
  copyAssets(assets);
  const sStart = 39.2, sEnd = 53.2;
  const dur = Number((sEnd - sStart).toFixed(3));
  buildBasePlate(
    join(dir, 'plate.mp4'),
    sStart, sEnd,
    "curves=all='0/0.02 0.25/0.23 0.75/0.78 1/0.98',eq=contrast=1.03:saturation=0.96",
    [
      { file: 'cc0-paper-flip.wav', at: 0.2, vol: 0.24 },
      { file: 'cc0-whoosh-reverse.wav', at: 2.3, vol: 0.18 },
      { file: 'cc0-paper-flip.wav', at: 5.5, vol: 0.22 },
      { file: 'cc0-deep-boom.wav', at: 10.6, vol: 0.14 },
    ],
    true, 960, 1080
  );

  const words = getWords(sStart, sEnd);
  const phrases = groupPhrases(words, 4, 24);
  const chapters = [
    { num: '01', label: 'STUDIES', icon: 'book.svg', at: 1.6, end: 3.8, img: 'study-book.jpg' },
    { num: '02', label: 'CRICKET', icon: 'trophy.svg', at: 3.0, end: 5.2, img: 'cricket.jpg' },
    { num: '03', label: 'CONTENT', icon: 'camera.svg', at: 4.1, end: 6.4, img: 'camera.jpg' },
    { num: '04', label: 'PHYSIQUE', icon: 'dumbbell.svg', at: 5.2, end: 8.6, img: 'gym.jpg' },
  ];

  const capHtml = phrases.map((p, i) => `
    <div class="clip sw-cap" id="sc-${i}" data-track-index="4" data-track-kind="captions" data-start="${p.start.toFixed(3)}" data-duration="${Math.max(0.25, Math.min(dur - p.start, p.end - p.start)).toFixed(3)}">
      <div class="sw-cap-strip">${p.words.map((w, wi) => `<span class="sw-kw" id="sk-${i}-${wi}">${esc(w.text)}</span>`).join(' ')}</div>
    </div>`).join('\n');

  const cardHtml = chapters.map((c, i) => `
    <div class="clip sw-item" id="si-${i}" data-track-index="5" data-start="${c.at.toFixed(3)}" data-duration="${(dur - c.at).toFixed(3)}" style="left:${72 + (i % 2) * 480}px; top:${i < 2 ? 1315 : 1535}px;">
      <div class="sw-item-in" id="sii-${i}">
        <img class="sw-thumb" src="./assets/${c.img}" alt="${c.label}" />
        <div class="sw-item-meta">
          <div class="sw-num">${c.num}</div>
          <div class="sw-lab"><img class="sw-ico" src="./assets/${c.icon}" alt="" /><span>${c.label}</span></div>
        </div>
      </div>
    </div>`).join('\n');

  const tweens = [
    `tl.fromTo('#sw-bar', { scaleX: 0 }, { scaleX: 1, duration: ${dur.toFixed(3)}, ease: 'none' }, 0);`,
    `tl.fromTo('#sw-head', { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 0.05);`,
  ];
  chapters.forEach((c, i) => {
    tweens.push(`tl.fromTo('#sii-${i}', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' }, ${c.at.toFixed(3)});`);
  });
  phrases.forEach((p, i) => {
    p.words.forEach((w, wi) => {
      tweens.push(`tl.fromTo('#sk-${i}-${wi}', { opacity: 0 }, { opacity: 1, duration: 0.01 }, ${Math.max(p.start, w.start).toFixed(3)});`);
    });
  });
  // Closing Swiss poster hold (1.8s breathing room)
  tweens.push(`tl.fromTo('#sw-end-num', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' }, 11.4);`);
  tweens.push(`tl.fromTo('#sw-end-txt', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.38, ease: 'power3.out' }, 11.65);`);

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>ReelPress Demo — Swiss Grid</title>${FONTS}<style>
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{width:1080px;height:1920px;overflow:hidden;background:#EAE9E5;font-family:"Inter",sans-serif}
    #root{position:relative;width:1080px;height:1920px;overflow:hidden}
    .clip{position:absolute}
    #bg{position:absolute;inset:0;background:#EAE9E5;z-index:0}
    #cols{position:absolute;inset:0 56px;display:grid;grid-template-columns:repeat(6,1fr);gap:18px;z-index:1;pointer-events:none}
    #cols div{border-left:1px solid rgba(17,17,17,0.11);border-right:1px solid rgba(17,17,17,0.05)}
    #sw-prog{left:0;top:0;width:1080px;height:8px;background:rgba(17,17,17,0.08);z-index:9}
    #sw-bar{width:1080px;height:8px;background:#E30613;transform-origin:left center}
    #sw-head{left:72px;top:64px;width:936px;display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #111111;padding-bottom:18px;z-index:5}
    .sh-l{font-size:56px;font-weight:800;letter-spacing:-0.04em;line-height:0.95;color:#111111}
    .sh-l span{color:#E30613}
    .sh-r{font-family:"JetBrains Mono",monospace;font-size:20px;font-weight:600;color:#111111;text-align:right;line-height:1.35}
    #plate-frame{position:absolute;left:72px;top:210px;width:936px;height:1052px;border:2px solid #111111;background:#111111;overflow:hidden;z-index:2;box-shadow:14px 14px 0 #111111}
    #plate{left:72px;top:210px;width:936px;height:1052px;object-fit:cover;z-index:3;display:block}
    .sw-cap{left:72px;top:1145px;width:936px;z-index:6;display:flex;justify-content:flex-start}
    .sw-cap-strip{background:#FFFFFF;color:#111111;font-size:44px;font-weight:700;letter-spacing:-0.02em;padding:12px 22px;border-left:8px solid #E30613;box-shadow:0 10px 24px rgba(0,0,0,0.2)}
    .sw-kw{opacity:0}
    .sw-item{width:456px;height:190px;z-index:5}
    .sw-item-in{display:flex;gap:16px;background:#FFFFFF;border:2px solid #111111;padding:12px;height:190px;align-items:center}
    .sw-thumb{width:160px;height:162px;object-fit:cover;filter:grayscale(1) contrast(1.15);border:1px solid rgba(17,17,17,0.16)}
    .sw-item-meta{display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:6px 0}
    .sw-num{font-size:78px;font-weight:800;line-height:0.9;color:#E30613;letter-spacing:-0.04em}
    .sw-lab{display:flex;align-items:center;gap:8px;font-family:"JetBrains Mono",monospace;font-size:21px;font-weight:600;color:#111111}
    .sw-ico{width:22px;height:22px}
    #sw-foot{left:72px;bottom:76px;width:936px;display:flex;justify-content:space-between;font-family:"JetBrains Mono",monospace;font-size:19px;font-weight:600;color:rgba(17,17,17,0.68);border-top:2px solid #111111;padding-top:12px;z-index:5}
    #sw-end{left:0;top:0;width:1080px;height:1920px;background:#FFFFFF;z-index:8;display:flex;flex-direction:column;justify-content:center;padding:84px}
    #sw-end-num{font-size:260px;font-weight:800;line-height:0.85;letter-spacing:-0.06em;color:#111111}
    .se-rule{width:100%;height:6px;background:#111111;margin:36px 0 28px}
    .se-sub{font-size:44px;font-weight:600;color:#111111;margin-bottom:14px}
    #sw-end-txt{font-family:"Oswald",sans-serif;font-size:150px;font-weight:700;line-height:0.94;color:#E30613;text-transform:uppercase}
    .se-foot{margin-top:80px;font-family:"JetBrains Mono",monospace;font-size:22px;font-weight:600;color:rgba(17,17,17,0.6);letter-spacing:0.1em}
  </style></head><body>
  <div id="root" data-composition-id="swdemo" data-start="0" data-duration="${dur.toFixed(3)}" data-width="1080" data-height="1920">
    <div id="bg"></div>
    <div id="cols"><div></div><div></div><div></div><div></div><div></div><div></div></div>
    <div class="clip" id="sw-prog" data-track-index="7" data-start="0" data-duration="${dur.toFixed(3)}"><div id="sw-bar"></div></div>
    <div class="clip" id="sw-head" data-track-index="5" data-start="0" data-duration="11.350">
      <div class="sh-l">SWISS<span>/</span>GRID</div>
      <div class="sh-r">REELPRESS v1.1<br/>EDITORIAL CRISP</div>
    </div>
    <div id="plate-frame"></div>
    <video class="clip" id="plate" src="./plate.mp4" data-track-index="1" data-start="0" data-duration="${dur.toFixed(3)}" data-has-audio="true" playsinline preload="auto"></video>
    ${capHtml}
    ${cardHtml}
    <div class="clip" id="sw-foot" data-track-index="5" data-start="0" data-duration="11.350"><span>01–04 CHAPTER INDEX</span><span>1080×1920 · 25FPS</span></div>
    <div class="clip" id="sw-end" data-track-index="6" data-start="11.350" data-duration="${(dur - 11.35).toFixed(3)}">
      <div id="sw-end-num">04</div>
      <div class="se-rule"></div>
      <div class="se-sub">real footage, zero templates:</div>
      <div id="sw-end-txt">SWISS GRID</div>
      <div class="se-foot">REELPRESS · EDITORIAL REEL PACK</div>
    </div>
  </div>
  <script>window.__timelines=window.__timelines||{};const tl=gsap.timeline({paused:true});${tweens.join('\n')};window.__timelines['swdemo']=tl;</script>
  </body></html>`;

  writeFileSync(join(dir, 'index.html'), html, 'utf8');
  writeFileSync(join(dir, 'hyperframes.json'), JSON.stringify({ name: 'demo-swiss-grid', entry: 'index.html', width: W, height: H, fps: FPS }, null, 2), 'utf8');
  console.log('[BUILT] swiss-grid');
}

// =========================================================
// DEMO 2: NEWSPAPER FRONT PAGE (13.5s)
// =========================================================
if (only === 'all' || only === 'news') {
  const dir = join(outRoot, 'newspaper-frontpage');
  const assets = join(dir, 'assets');
  copyAssets(assets);
  const sStart = 2.6, sEnd = 16.1;
  const dur = Number((sEnd - sStart).toFixed(3));
  buildBasePlate(
    join(dir, 'plate.mp4'),
    sStart, sEnd,
    "curves=all='0/0.05 0.25/0.25 0.75/0.77 1/0.95',colorbalance=rm=0.03:bm=-0.02,eq=saturation=0.88",
    [
      { file: 'cc0-paper-riffle.wav', at: 0.1, vol: 0.28 },
      { file: 'cc0-paper-flip.wav', at: 4.5, vol: 0.24 },
      { file: 'cc0-paper-flip.wav', at: 7.4, vol: 0.22 },
      { file: 'cc0-whoosh-reverse.wav', at: 10.7, vol: 0.20 },
    ],
    true, 960, 960
  );

  const words = getWords(sStart, sEnd);
  const phrases = groupPhrases(words, 5, 28);
  const cutouts = [
    { img: 'laptop.jpg', label: 'FIG.1 · TECH', at: 5.0, end: 7.1 },
    { img: 'camera.jpg', label: 'FIG.2 · CONTENT', at: 5.8, end: 8.2 },
    { img: 'cricket.jpg', label: 'FIG.3 · CRICKET', at: 6.4, end: 9.6 },
    { img: 'gym.jpg', label: 'FIG.4 · FITNESS', at: 6.9, end: 10.8 },
  ];

  const capHtml = phrases.map((p, i) => `
    <div class="clip np-cap" id="nc-${i}" data-track-index="4" data-track-kind="captions" data-start="${p.start.toFixed(3)}" data-duration="${Math.max(0.25, Math.min(dur - p.start, p.end - p.start)).toFixed(3)}">
      <div class="np-cap-in">${p.words.map((w, wi) => `<span class="np-kw" id="nk-${i}-${wi}">${esc(w.text)}</span>`).join(' ')}</div>
    </div>`).join('\n');

  const cutHtml = cutouts.map((c, i) => `
    <div class="clip np-cut" id="ncut-${i}" data-track-index="5" data-start="${c.at.toFixed(3)}" data-duration="${(c.end - c.at).toFixed(3)}" style="left:${72 + (i % 2) * 484}px; top:1405px;">
      <div class="np-cut-in" id="ncuti-${i}">
        <img class="np-cimg" src="./assets/${c.img}" alt="${c.label}" />
        <div class="np-clab">${c.label}</div>
      </div>
    </div>`).join('\n');

  const tweens = [
    `tl.fromTo('#np-mast', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 0.05);`,
    `tl.fromTo('#np-rule', { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, 0.25);`,
  ];
  cutouts.forEach((c, i) => {
    tweens.push(`tl.fromTo('#ncuti-${i}', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power3.out' }, ${c.at.toFixed(3)});`);
    tweens.push(`tl.to('#ncuti-${i}', { opacity: 0, duration: 0.2 }, ${(c.end - 0.22).toFixed(3)});`);
  });
  phrases.forEach((p, i) => {
    p.words.forEach((w, wi) => {
      tweens.push(`tl.fromTo('#nk-${i}-${wi}', { opacity: 0 }, { opacity: 1, duration: 0.01 }, ${Math.max(p.start, w.start).toFixed(3)});`);
    });
  });
  tweens.push(`tl.fromTo('#np-end-hl', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' }, 11.1);`);
  tweens.push(`tl.fromTo('#np-end-line', { scaleX: 0 }, { scaleX: 1, duration: 0.42, ease: 'power3.out' }, 11.4);`);

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>ReelPress Demo — Newspaper Front Page</title>${FONTS}<style>
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{width:1080px;height:1920px;overflow:hidden;background:#F1ECE1;font-family:"Inter",sans-serif}
    #root{position:relative;width:1080px;height:1920px;overflow:hidden}
    .clip{position:absolute}
    #bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,#F5F1E8 0%,#EDE6D7 65%,#DDD4C2 100%);z-index:0}
    #np-mast{left:72px;top:60px;width:936px;text-align:center;z-index:5}
    .np-meta{display:flex;justify-content:space-between;font-family:"JetBrains Mono",monospace;font-size:18px;font-weight:600;color:#1B1A18;border-top:2px solid #1B1A18;border-bottom:1px solid #1B1A18;padding:8px 0;margin-bottom:16px}
    .np-title{font-family:"Playfair Display",Georgia,serif;font-weight:900;font-size:84px;line-height:0.95;color:#1B1A18;letter-spacing:-0.02em}
    .np-sub{font-family:"Playfair Display",Georgia,serif;font-style:italic;font-size:32px;color:#9E2A2B;margin-top:8px}
    #np-rule{left:72px;top:292px;width:936px;height:6px;background:#1B1A18;transform-origin:left center;z-index:5}
    #np-frame{position:absolute;left:72px;top:330px;width:936px;height:936px;border:3px solid #1B1A18;padding:12px;background:#F8F4EC;z-index:2}
    #plate{left:84px;top:342px;width:912px;height:912px;object-fit:cover;z-index:3;display:block}
    .np-cap{left:72px;top:1292px;width:936px;text-align:center;z-index:6}
    .np-cap-in{font-family:"Playfair Display",Georgia,serif;font-weight:700;font-size:48px;line-height:1.18;color:#1B1A18;border-bottom:2px solid #1B1A18;padding-bottom:14px}
    .np-kw{opacity:0}
    .np-cut{width:452px;z-index:5}
    .np-cut-in{border:2px solid #1B1A18;background:#F8F4EC;padding:10px}
    .np-cimg{width:100%;height:260px;object-fit:cover;display:block;filter:grayscale(1) contrast(1.22) sepia(0.14)}
    .np-clab{font-family:"JetBrains Mono",monospace;font-size:18px;font-weight:600;color:#9E2A2B;margin-top:8px;letter-spacing:0.08em}
    #np-foot{left:72px;bottom:70px;width:936px;display:flex;justify-content:space-between;font-family:"JetBrains Mono",monospace;font-size:18px;font-weight:600;color:#1B1A18;border-top:2px solid #1B1A18;padding-top:10px;z-index:5}
    #np-end{left:0;top:0;width:1080px;height:1920px;background:#F1ECE1;z-index:8;display:flex;align-items:center;justify-content:center;padding:84px}
    .ne-box{width:100%;border-top:4px solid #1B1A18;border-bottom:4px solid #1B1A18;padding:84px 16px;text-align:center}
    .ne-k{font-family:"JetBrains Mono",monospace;font-size:22px;font-weight:600;color:#9E2A2B;letter-spacing:0.16em;margin-bottom:24px}
    #np-end-hl{font-family:"Playfair Display",Georgia,serif;font-weight:900;font-size:112px;line-height:0.96;color:#1B1A18}
    #np-end-line{width:100%;height:12px;background:#9E2A2B;margin-top:26px;transform-origin:left center}
  </style></head><body>
  <div id="root" data-composition-id="npdemo" data-start="0" data-duration="${dur.toFixed(3)}" data-width="1080" data-height="1920">
    <div id="bg"></div>
    <div class="clip" id="np-mast" data-track-index="5" data-start="0" data-duration="11.000">
      <div class="np-meta"><span>VOL. 01 · NO. 01</span><span>HYDERABAD</span><span>2026 EDITION</span></div>
      <div class="np-title">THE DAILY RECORD</div>
      <div class="np-sub">Front-Page Talking Head · ReelPress</div>
    </div>
    <div class="clip" id="np-rule" data-track-index="5" data-start="0" data-duration="11.000"></div>
    <div id="np-frame"></div>
    <video class="clip" id="plate" src="./plate.mp4" data-track-index="1" data-start="0" data-duration="${dur.toFixed(3)}" data-has-audio="true" playsinline preload="auto"></video>
    ${capHtml}
    ${cutHtml}
    <div class="clip" id="np-foot" data-track-index="5" data-start="0" data-duration="11.000"><span>WARM MATTE + B&amp;W ARCHIVE</span><span>PAGE 01</span></div>
    <div class="clip" id="np-end" data-track-index="6" data-start="11.000" data-duration="${(dur - 11.0).toFixed(3)}">
      <div class="ne-box">
        <div class="ne-k">FRONT PAGE · STYLE 10</div>
        <div id="np-end-hl">Consistency<br/>Wins.</div>
        <div id="np-end-line"></div>
      </div>
    </div>
  </div>
  <script>window.__timelines=window.__timelines||{};const tl=gsap.timeline({paused:true});${tweens.join('\n')};window.__timelines['npdemo']=tl;</script>
  </body></html>`;

  writeFileSync(join(dir, 'index.html'), html, 'utf8');
  writeFileSync(join(dir, 'hyperframes.json'), JSON.stringify({ name: 'demo-newspaper-frontpage', entry: 'index.html', width: W, height: H, fps: FPS }, null, 2), 'utf8');
  console.log('[BUILT] newspaper-frontpage');
}

// =========================================================
// DEMO 3: MONOCHROME ESSAY (12.5s)
// =========================================================
if (only === 'all' || only === 'noir') {
  const dir = join(outRoot, 'monochrome-essay');
  mkdirSync(dir, { recursive: true });
  const sStart = 42.6, sEnd = 55.1;
  const dur = Number((sEnd - sStart).toFixed(3));
  buildBasePlate(
    join(dir, 'plate.mp4'),
    sStart, sEnd,
    "hue=s=0,curves=all='0/0.0 0.28/0.18 0.72/0.86 1/0.98',noise=alls=5:allf=t",
    [
      { file: 'cc0-piano-sting.wav', at: 0.0, vol: 0.22 },
      { file: 'cc0-swell-short.wav', at: 9.2, vol: 0.18 },
    ],
    true, 1080, 1920
  );

  const words = getWords(sStart, sEnd);
  const phrases = groupPhrases(words, 5, 32);

  const capHtml = phrases.map((p, i) => `
    <div class="clip nr-cap" id="nrc-${i}" data-track-index="4" data-track-kind="captions" data-start="${p.start.toFixed(3)}" data-duration="${Math.max(0.3, Math.min(dur - p.start, p.end - p.start)).toFixed(3)}">
      <div class="nr-cap-in">${p.words.map((w, wi) => `<span class="nr-kw" id="nrk-${i}-${wi}">${esc(w.text)}</span>`).join(' ')}</div>
    </div>`).join('\n');

  const tweens = [
    `tl.fromTo('#nr-top', { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0.1);`,
    `tl.fromTo('#nr-bar', { scaleX: 0 }, { scaleX: 1, duration: ${dur.toFixed(3)}, ease: 'none' }, 0);`,
  ];
  phrases.forEach((p, i) => {
    p.words.forEach((w, wi) => {
      tweens.push(`tl.fromTo('#nrk-${i}-${wi}', { opacity: 0 }, { opacity: 1, duration: 0.08, ease: 'power1.out' }, ${Math.max(p.start, w.start).toFixed(3)});`);
    });
  });
  tweens.push(`tl.fromTo('#nr-end-txt', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 10.35);`);

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>ReelPress Demo — Monochrome Essay</title>${FONTS}<style>
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{width:1080px;height:1920px;overflow:hidden;background:#0B0B0B;font-family:"Inter",sans-serif}
    #root{position:relative;width:1080px;height:1920px;overflow:hidden}
    .clip{position:absolute}
    #bg{position:absolute;inset:0;background:#0B0B0B;z-index:0}
    #plate{left:0;top:0;width:1080px;height:1920px;object-fit:cover;z-index:1;display:block}
    #shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0.62) 0%,rgba(0,0,0,0.08) 22%,rgba(0,0,0,0.08) 58%,rgba(0,0,0,0.72) 100%);z-index:2;pointer-events:none}
    #nr-top{left:72px;top:72px;width:936px;display:flex;justify-content:space-between;font-family:"JetBrains Mono",monospace;font-size:19px;font-weight:500;letter-spacing:0.18em;color:rgba(240,239,234,0.78);border-bottom:1px solid rgba(240,239,234,0.32);padding-bottom:12px;z-index:5}
    #nr-prog{left:0;bottom:0;width:1080px;height:4px;background:rgba(255,255,255,0.12);z-index:9}
    #nr-bar{width:1080px;height:4px;background:#F0EFEA;transform-origin:left center}
    .nr-cap{left:96px;top:1270px;width:888px;text-align:center;z-index:6}
    .nr-cap-in{font-family:"Playfair Display",Georgia,serif;font-style:italic;font-weight:500;font-size:62px;line-height:1.22;color:#F0EFEA;text-shadow:0 6px 24px rgba(0,0,0,0.88)}
    .nr-kw{opacity:0}
    #nr-end{left:0;top:0;width:1080px;height:1920px;background:#0B0B0B;z-index:8;display:flex;align-items:center;justify-content:center;padding:84px}
    .ne-wrap{text-align:center;border-top:1px solid rgba(240,239,234,0.35);border-bottom:1px solid rgba(240,239,234,0.35);padding:92px 24px;width:100%}
    .ne-m{font-family:"JetBrains Mono",monospace;font-size:20px;letter-spacing:0.24em;color:rgba(240,239,234,0.62);margin-bottom:34px}
    #nr-end-txt{font-family:"Playfair Display",Georgia,serif;font-style:italic;font-weight:600;font-size:148px;line-height:1.0;color:#F0EFEA}
    .ne-s{font-family:"Inter",sans-serif;font-size:26px;letter-spacing:0.06em;color:rgba(240,239,234,0.68);margin-top:26px}
  </style></head><body>
  <div id="root" data-composition-id="nrdemo" data-start="0" data-duration="${dur.toFixed(3)}" data-width="1080" data-height="1920">
    <div id="bg"></div>
    <video class="clip" id="plate" src="./plate.mp4" data-track-index="1" data-start="0" data-duration="${dur.toFixed(3)}" data-has-audio="true" playsinline preload="auto"></video>
    <div id="shade"></div>
    <div class="clip" id="nr-top" data-track-index="5" data-start="0" data-duration="10.150"><span>MONOCHROME ESSAY</span><span>SILVER NOIR</span></div>
    ${capHtml}
    <div class="clip" id="nr-prog" data-track-index="7" data-start="0" data-duration="${dur.toFixed(3)}"><div id="nr-bar"></div></div>
    <div class="clip" id="nr-end" data-track-index="6" data-start="10.150" data-duration="${(dur - 10.15).toFixed(3)}">
      <div class="ne-wrap">
        <div class="ne-m">ESSAY 01 · REELPRESS</div>
        <div id="nr-end-txt">together.</div>
        <div class="ne-s">Silver Noir · Serif Whisper</div>
      </div>
    </div>
  </div>
  <script>window.__timelines=window.__timelines||{};const tl=gsap.timeline({paused:true});${tweens.join('\n')};window.__timelines['nrdemo']=tl;</script>
  </body></html>`;

  writeFileSync(join(dir, 'index.html'), html, 'utf8');
  writeFileSync(join(dir, 'hyperframes.json'), JSON.stringify({ name: 'demo-monochrome-essay', entry: 'index.html', width: W, height: H, fps: FPS }, null, 2), 'utf8');
  console.log('[BUILT] monochrome-essay');
}
