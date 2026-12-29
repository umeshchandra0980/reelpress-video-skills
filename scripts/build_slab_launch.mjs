#!/usr/bin/env node
/**
 * REELPRESS — 12.0s 1920x1080 60fps SaaS Launch Film (S LAB / Prompt Motion Grade)
 * ZERO dark webcam crop. 100% controlled vector + studio UI + real photography stage.
 * 6 distinct scenes (~2s each), physical spring easing, high-bitrate CFR 60fps output,
 * real audio waveform, Hold-the-Edge Portra 400 photo wipe, CC0 SFX, -14 LUFS mastering.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const outDir = resolve('D:/reel-skills/work/slab-launch');
const assetsDir = join(outDir, 'assets');
const sfxDir = 'D:/reel-skills/skills/ghost-editor/library/sfx';
const bgmFile = 'D:/reel-skills/skills/agent-video-editor/skills/editing-videos/library/music/music-emotional-piano-loop.mp3';
const ffBin = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
const wavePath = resolve('D:/reel-skills/work/jabeer/waveform-64.json');
mkdirSync(assetsDir, { recursive: true });

// Copy crisp real photo for Scene 4 color-grade split showcase
for (const name of ['study-book.jpg', 'cricket.jpg', 'gym.jpg', 'laptop.jpg']) {
  const from = join('D:/reel-skills/work/assets', name);
  if (existsSync(from)) copyFileSync(from, join(assetsDir, name));
}
const waveform = existsSync(wavePath) ? JSON.parse(readFileSync(wavePath, 'utf8')).slice(0, 36) : Array.from({ length: 36 }, (_, i) => 0.35 + 0.6 * Math.abs(Math.sin(i * 0.55)));

const DUR = 12.0;
const W = 1920;
const H = 1080;
const FPS = 60;

// Build clean 12.0s mastered audio bed with surgical SFX hits (riser -> impact -> swoosh -> settle)
const audioPath = join(outDir, 'master-audio.wav');
{
  const sfx = [
    { file: 'cc0-whoosh-reverse.wav', at: 0.02, vol: 0.28 },
    { file: 'cc0-paper-flip.wav',     at: 0.78, vol: 0.34 },
    { file: 'cc0-whoosh-reverse.wav', at: 1.72, vol: 0.24 },
    { file: 'cc0-paper-flip.wav',     at: 2.35, vol: 0.14 },
    { file: 'cc0-paper-flip.wav',     at: 2.65, vol: 0.12 },
    { file: 'cc0-paper-flip.wav',     at: 2.95, vol: 0.10 },
    { file: 'cc0-paper-flip.wav',     at: 3.60, vol: 0.30 }, // Enter click!
    { file: 'cc0-riser-short.wav',    at: 3.35, vol: 0.24 },
    { file: 'cc0-deep-boom.wav',      at: 4.02, vol: 0.28 },
    { file: 'cc0-paper-riffle.wav',   at: 4.22, vol: 0.24 },
    { file: 'cc0-paper-riffle.wav',   at: 4.42, vol: 0.18 },
    { file: 'cc0-whoosh-reverse.wav', at: 5.95, vol: 0.26 },
    { file: 'cc0-swell-short.wav',    at: 6.20, vol: 0.26 },
    { file: 'cc0-deep-boom.wav',      at: 8.30, vol: 0.38 }, // Dark obsidian stage drop!
    { file: 'cc0-paper-flip.wav',     at: 8.55, vol: 0.22 },
    { file: 'cc0-paper-flip.wav',     at: 8.75, vol: 0.18 },
    { file: 'cc0-riser-short.wav',    at: 9.55, vol: 0.22 },
    { file: 'cc0-piano-sting.wav',    at: 10.20, vol: 0.36 }, // Clean hero wordmark hit
  ];
  const inputs = [];
  const parts = [];
  const mix = [];
  let idx = 0;
  for (const ev of sfx) {
    const ms = Math.max(0, Math.round(ev.at * 1000));
    inputs.push('-i', join(sfxDir, ev.file));
    parts.push(`[${idx}:a]aresample=48000,volume=${ev.vol},adelay=${ms}|${ms}[s${idx}]`);
    mix.push(`[s${idx}]`);
    idx++;
  }
  if (existsSync(bgmFile)) {
    inputs.push('-i', bgmFile);
    parts.push(`[${idx}:a]aresample=48000,aloop=loop=-1:size=2e+09,atrim=0:${DUR},afade=t=in:st=0:d=0.4,afade=t=out:st=10.3:d=1.6,volume=0.18[bgm]`);
    mix.push('[bgm]');
    idx++;
  }
  const aFilter = `${parts.join(';')};${mix.join('')}amix=inputs=${mix.length}:duration=longest:normalize=0,atrim=0:${DUR},loudnorm=I=-14:TP=-1.0:LRA=11[aout]`;
  const r = spawnSync(ffBin, ['-y', '-hide_banner', '-loglevel', 'error', ...inputs, '-filter_complex', aFilter, '-map', '[aout]', '-ar', '48000', '-ac', '2', audioPath], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('Audio build failed');
}

const promptText = 'Edit raw.mp4 in Swiss Grid · Portra 400 · -14 LUFS';
const bars = waveform.map((v, i) => {
  const h = Math.round(14 + v * 58);
  const y = Math.round((84 - h) / 2);
  return `<rect x="${i * 11}" y="${y}" width="6" height="${h}" rx="3" fill="${i < 24 ? '#E30613' : '#111111'}"/>`;
}).join('');

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <link rel="icon" href="data:," />
  <title>ReelPress — 12s 60fps Launch Film</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1920px; height: 1080px; overflow: hidden; background: #F5F4F0; font-family: "Inter", sans-serif; -webkit-font-smoothing: antialiased; }
    #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
    .clip { position: absolute; inset: 0; width: 1920px; height: 1080px; }

    /* Shared crisp studio grid background */
    #bg-stage { position: absolute; inset: 0; background: radial-gradient(circle at 50% 42%, #FFFFFF 0%, #F4F3EE 62%, #E8E5DC 100%); z-index: 0; }
    #bg-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(17,17,17,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(17,17,17,0.045) 1px, transparent 1px); background-size: 80px 80px; z-index: 1; }
    #top-chrome { position: absolute; left: 72px; right: 72px; top: 48px; display: flex; justify-content: space-between; align-items: center; font-family: "JetBrains Mono", monospace; font-size: 16px; font-weight: 600; letter-spacing: 0.14em; color: rgba(17,17,17,0.48); z-index: 20; }
    #top-chrome strong { color: #111111; }
    #top-chrome span.red { color: #E30613; }

    /* SCENE 1 — Kinetic Hook (0 -> 1.95s) */
    #s1 { display: flex; align-items: center; justify-content: center; z-index: 4; }
    .s1-line { display: flex; align-items: center; gap: 36px; }
    .s1-w { font-family: "Bricolage Grotesque", sans-serif; font-weight: 800; font-size: 148px; letter-spacing: -0.045em; line-height: 0.95; color: #111111; }
    #s1-arrow { width: 112px; height: 12px; background: #E30613; border-radius: 99px; transform-origin: left center; }
    #s1-pill { background: #111111; color: #FFFFFF; padding: 18px 44px; border-radius: 28px; box-shadow: 0 32px 70px rgba(17,17,17,0.22); }
    #s1-pill .s1-w { color: #FFFFFF; }
    #s1-pill .dot { color: #E30613; }

    /* SCENE 2 — Prompt Composer UI (1.9 -> 4.05s) */
    #s2 { display: flex; align-items: center; justify-content: center; z-index: 5; }
    .prompt-shell {
      width: 1320px; background: rgba(255,255,255,0.92); backdrop-filter: blur(20px);
      border: 1.5px solid rgba(17,17,17,0.12); border-radius: 32px;
      box-shadow: 0 50px 120px rgba(17,17,17,0.16), 0 8px 24px rgba(17,17,17,0.06);
      padding: 40px 44px; position: relative; overflow: hidden;
    }
    .p-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .p-dots { display: flex; gap: 10px; }
    .p-dots span { width: 13px; height: 13px; border-radius: 50%; background: #E2E0D8; }
    .p-dots span:first-child { background: #E30613; }
    .p-badge { font-family: "JetBrains Mono", monospace; font-size: 16px; font-weight: 600; letter-spacing: 0.1em; color: #111111; background: #F1EFE9; padding: 8px 16px; border-radius: 99px; }
    .p-input-row { display: flex; align-items: center; gap: 20px; background: #F7F6F2; border: 2px solid #111111; border-radius: 22px; padding: 26px 28px; }
    .p-prompt-wrap { flex: 1; font-family: "Bricolage Grotesque", sans-serif; font-size: 40px; font-weight: 600; letter-spacing: -0.02em; color: #111111; white-space: nowrap; overflow: hidden; }
    #p-typed { display: inline-block; overflow: hidden; white-space: nowrap; vertical-align: middle; }
    #p-caret { display: inline-block; width: 4px; height: 42px; background: #E30613; vertical-align: middle; margin-left: 4px; }
    #p-go { background: #E30613; color: #FFFFFF; font-family: "Inter", sans-serif; font-weight: 700; font-size: 24px; padding: 18px 34px; border-radius: 16px; white-space: nowrap; box-shadow: 0 12px 26px rgba(227,6,19,0.28); }
    .p-chips { display: flex; gap: 14px; margin-top: 24px; font-family: "JetBrains Mono", monospace; font-size: 16px; font-weight: 600; color: rgba(17,17,17,0.62); }
    .p-chip { border: 1px solid rgba(17,17,17,0.14); background: #FFFFFF; padding: 9px 18px; border-radius: 99px; }

    /* SCENE 3 — 3-Card Pipeline Deck Deal (4.0 -> 6.25s) */
    #s3 { display: flex; align-items: center; justify-content: center; gap: 34px; z-index: 6; perspective: 1400px; }
    .p-card {
      width: 490px; height: 540px; background: #FFFFFF; border-radius: 28px;
      border: 1.5px solid rgba(17,17,17,0.14); padding: 38px; position: relative; overflow: hidden;
      box-shadow: 0 40px 90px rgba(17,17,17,0.14), 0 6px 18px rgba(17,17,17,0.05);
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .pc-sheen { position: absolute; top: 0; left: 0; width: 55%; height: 100%; background: linear-gradient(108deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0) 100%); pointer-events: none; }
    .pc-num { font-family: "JetBrains Mono", monospace; font-size: 20px; font-weight: 700; color: #E30613; letter-spacing: 0.14em; }
    .pc-title { font-family: "Bricolage Grotesque", sans-serif; font-weight: 800; font-size: 56px; line-height: 0.98; letter-spacing: -0.04em; color: #111111; margin-top: 10px; }
    .pc-desc { font-size: 22px; color: #5A5852; line-height: 1.4; margin-top: 14px; }
    .pc-viz { background: #F5F4F0; border-radius: 18px; padding: 22px; border: 1px solid rgba(17,17,17,0.08); }
    .pc-bars { display: flex; flex-direction: column; gap: 14px; }
    .w-row { display: flex; justify-content: space-between; align-items: center; font-family: "JetBrains Mono", monospace; font-size: 20px; font-weight: 600; color: #111111; }
    .w-tag { background: #111111; color: #fff; padding: 4px 12px; border-radius: 8px; font-size: 16px; }
    .w-tag.red { background: #E30613; }
    .swatch-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .sw-box { height: 74px; border-radius: 12px; border: 1px solid rgba(0,0,0,0.08); }

    /* SCENE 4 — Split Portra 400 Color-Grade Wipe (6.2 -> 8.35s) */
    #s4 { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 30px; z-index: 7; }
    .s4-kicker { font-family: "JetBrains Mono", monospace; font-size: 20px; font-weight: 700; letter-spacing: 0.16em; color: #E30613; }
    .s4-frame { position: relative; width: 1400px; height: 690px; border-radius: 30px; overflow: hidden; box-shadow: 0 48px 110px rgba(17,17,17,0.22); border: 2px solid #111111; background: #111; }
    .s4-img { position: absolute; inset: 0; width: 1400px; height: 690px; object-fit: cover; display: block; }
    #s4-raw { filter: grayscale(0.65) contrast(0.84) brightness(0.95); }
    #s4-graded-wrap { position: absolute; inset: 0; overflow: hidden; }
    #s4-graded { filter: sepia(0.18) saturate(1.22) contrast(1.12) brightness(1.03); }
    #s4-divider { position: absolute; top: 0; left: 0; width: 6px; height: 690px; background: #FFFFFF; box-shadow: 0 0 24px rgba(0,0,0,0.5); }
    #s4-handle { position: absolute; top: 315px; left: -24px; width: 54px; height: 54px; border-radius: 50%; background: #E30613; border: 4px solid #FFFFFF; box-shadow: 0 10px 24px rgba(0,0,0,0.35); }
    .s4-label { position: absolute; top: 28px; padding: 10px 20px; border-radius: 99px; font-family: "JetBrains Mono", monospace; font-size: 18px; font-weight: 700; letter-spacing: 0.1em; }
    .s4-l-left { left: 28px; background: rgba(17,17,17,0.82); color: #FFFFFF; }
    .s4-l-right { right: 28px; background: #E30613; color: #FFFFFF; }
    .s4-title { font-family: "Bricolage Grotesque", sans-serif; font-weight: 700; font-size: 40px; letter-spacing: -0.02em; color: #111111; }

    /* SCENE 5 — Obsidian High-Contrast Metrics Drop (8.3 -> 10.25s) */
    #s5 { background: #0A0A0B; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 58px; z-index: 8; }
    .s5-k { font-family: "JetBrains Mono", monospace; font-size: 20px; font-weight: 700; letter-spacing: 0.2em; color: #E30613; }
    .s5-row { display: flex; gap: 110px; align-items: flex-end; }
    .s5-stat { text-align: center; }
    .s5-num { font-family: "Bricolage Grotesque", sans-serif; font-weight: 800; font-size: 168px; line-height: 0.9; letter-spacing: -0.05em; color: #FFFFFF; }
    .s5-num span { color: #E30613; }
    .s5-lab { font-family: "JetBrains Mono", monospace; font-size: 22px; font-weight: 600; letter-spacing: 0.14em; color: rgba(255,255,255,0.62); margin-top: 18px; }

    /* SCENE 6 —发布会 Brand Wordmark Hold (>=1.2s still per R1!) */
    #s6 { background: #FFFFFF; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; z-index: 9; }
    #s6-mark { font-family: "Bricolage Grotesque", sans-serif; font-weight: 800; font-size: 196px; line-height: 0.92; letter-spacing: -0.055em; color: #111111; }
    #s6-mark span { color: #E30613; }
    #s6-sub { font-size: 38px; font-weight: 500; letter-spacing: -0.01em; color: #5A5852; }
    #s6-url { font-family: "JetBrains Mono", monospace; font-size: 24px; font-weight: 600; letter-spacing: 0.08em; color: #111111; border: 2px solid #111111; padding: 14px 32px; border-radius: 99px; margin-top: 16px; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="slab12" data-start="0" data-duration="${DUR.toFixed(3)}" data-width="${W}" data-height="${H}">
    <audio id="bgm-audio" src="./master-audio.wav" data-start="0" data-duration="${DUR.toFixed(3)}" data-volume="1"></audio>
    <div id="bg-stage"></div>
    <div id="bg-grid"></div>
    <div id="top-chrome">
      <span><strong>REELPRESS</strong> <span class="red">/</span> STUDIO FILM</span>
      <span>60 FPS · ZERO CREDITS · LOCAL-FIRST</span>
    </div>

    <!-- SCENE 1 -->
    <div class="clip" id="s1" data-track-index="1" data-start="0" data-duration="2.000">
      <div class="s1-line">
        <div class="s1-w" id="s1-a">Raw clip.</div>
        <div id="s1-arrow"></div>
        <div id="s1-pill"><div class="s1-w" id="s1-b">Studio reel<span class="dot">.</span></div></div>
      </div>
    </div>

    <!-- SCENE 2 -->
    <div class="clip" id="s2" data-track-index="2" data-start="1.900" data-duration="2.200">
      <div class="prompt-shell" id="p-shell">
        <div class="p-head">
          <div class="p-dots"><span></span><span></span><span></span></div>
          <div class="p-badge">CLAUDE CODE · CODEX · CURSOR</div>
        </div>
        <div class="p-input-row">
          <div class="p-prompt-wrap"><span id="p-typed">${promptText}</span><span id="p-caret"></span></div>
          <div id="p-go">Render →</div>
        </div>
        <div class="p-chips">
          <span class="p-chip">24 editorial styles</span>
          <span class="p-chip">8 caption packs</span>
          <span class="p-chip">12 FFmpeg grades</span>
          <span class="p-chip">CC0 SFX</span>
        </div>
      </div>
    </div>

    <!-- SCENE 3 -->
    <div class="clip" id="s3" data-track-index="3" data-start="4.000" data-duration="2.300">
      <div class="p-card" id="pc-1">
        <div class="pc-sheen" id="ps-1"></div>
        <div>
          <div class="pc-num">01 / MEASURE</div>
          <div class="pc-title">Frame-Exact Cuts.</div>
          <div class="pc-desc">Local RMS audio peaks, voice boundaries &amp; loudness profiling.</div>
        </div>
        <div class="pc-viz"><svg viewBox="0 0 396 84" width="396" height="84" xmlns="http://www.w3.org/2000/svg">${bars}</svg></div>
      </div>
      <div class="p-card" id="pc-2">
        <div class="pc-sheen" id="ps-2"></div>
        <div>
          <div class="pc-num">02 / WHISPER</div>
          <div class="pc-title">Word-Level Timing.</div>
          <div class="pc-desc">Offline faster-whisper synced with zero ugly grey boxes.</div>
        </div>
        <div class="pc-viz pc-bars">
          <div class="w-row"><span>"consistency"</span><span class="w-tag red">14.58s</span></div>
          <div class="w-row"><span>"starting now"</span><span class="w-tag">38.16s</span></div>
          <div class="w-row"><span>"together."</span><span class="w-tag">51.84s</span></div>
        </div>
      </div>
      <div class="p-card" id="pc-3">
        <div class="pc-sheen" id="ps-3"></div>
        <div>
          <div class="pc-num">03 / PALETTE</div>
          <div class="pc-title">Swiss &amp; Portra.</div>
          <div class="pc-desc">Zero-GPU FFmpeg film grades &amp; real Openverse photography.</div>
        </div>
        <div class="pc-viz swatch-strip">
          <div class="sw-box" style="background:#EAE9E5"></div>
          <div class="sw-box" style="background:#FFFFFF"></div>
          <div class="sw-box" style="background:#111111"></div>
          <div class="sw-box" style="background:#E30613"></div>
        </div>
      </div>
    </div>

    <!-- SCENE 4 -->
    <div class="clip" id="s4" data-track-index="4" data-start="6.200" data-duration="2.180">
      <div class="s4-kicker">ZERO-GPU FILM GRADING · LIVE WIPE</div>
      <div class="s4-frame" id="s4-box">
        <img class="s4-img" id="s4-raw" src="./assets/study-book.jpg" alt="Raw flat" />
        <div id="s4-graded-wrap"><img class="s4-img" id="s4-graded" src="./assets/study-book.jpg" alt="Portra 400" /></div>
        <div id="s4-divider"><div id="s4-handle"></div></div>
        <div class="s4-label s4-l-left">PORTRA 400</div>
        <div class="s4-label s4-l-right">FLAT LOG</div>
      </div>
      <div class="s4-title">Warm skin tones &amp; film curves in one FFmpeg command.</div>
    </div>

    <!-- SCENE 5 -->
    <div class="clip" id="s5" data-track-index="5" data-start="8.300" data-duration="1.960">
      <div class="s5-k">BUILT FOR LOCAL SPEED</div>
      <div class="s5-row">
        <div class="s5-stat" id="st-a"><div class="s5-num">60<span>fps</span></div><div class="s5-lab">FLUID OUTPUT</div></div>
        <div class="s5-stat" id="st-b"><div class="s5-num">$0</div><div class="s5-lab">RENDER CREDITS</div></div>
        <div class="s5-stat" id="st-c"><div class="s5-num">-14</div><div class="s5-lab">MASTERED LUFS</div></div>
      </div>
    </div>

    <!-- SCENE 6 -->
    <div class="clip" id="s6" data-track-index="6" data-start="10.200" data-duration="1.800">
      <div id="s6-mark">REEL<span>PRESS</span></div>
      <div id="s6-sub">One prompt. Zero credits. Local-first.</div>
      <div id="s6-url">github.com/umeshchandra0980/reelpress-video-skills</div>
    </div>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });

    // SCENE 1 (0 -> 1.95s)
    tl.fromTo('#s1-a', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.42, ease: 'expo.out' }, 0.06);
    tl.fromTo('#s1-arrow', { scaleX: 0 }, { scaleX: 1, duration: 0.34, ease: 'power4.inOut' }, 0.42);
    tl.fromTo('#s1-pill', { opacity: 0, x: 40, scale: 0.90 }, { opacity: 1, x: 0, scale: 1, duration: 0.48, ease: 'back.out(1.25)' }, 0.72);
    tl.to('#s1', { opacity: 0, scale: 0.96, duration: 0.22, ease: 'power2.in' }, 1.72);

    // SCENE 2 (1.9 -> 4.05s)
    tl.fromTo('#p-shell', { opacity: 0, y: 60, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.44, ease: 'expo.out' }, 1.92);
    tl.fromTo('#p-typed', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.05, ease: 'steps(34)' }, 2.28);
    tl.fromTo('#p-caret', { opacity: 1 }, { opacity: 0, duration: 0.14, repeat: 6, yoyo: true, ease: 'none' }, 2.28);
    tl.fromTo('#p-go', { scale: 1 }, { scale: 0.92, duration: 0.10, ease: 'power2.in' }, 3.55);
    tl.to('#p-go', { scale: 1.04, duration: 0.16, ease: 'back.out(2)' }, 3.65);
    tl.to('#p-shell', { opacity: 0, scale: 1.06, duration: 0.22, ease: 'power3.in' }, 3.84);

    // SCENE 3 — 3-Card Deck Deal + Clipped Sheen (4.0 -> 6.25s)
    tl.fromTo('#pc-1', { opacity: 0, y: 120, x: -90, rotation: -6, scale: 0.88 }, { opacity: 1, y: 0, x: 0, rotation: -1.6, scale: 1, duration: 0.46, ease: 'expo.out' }, 4.04);
    tl.fromTo('#pc-2', { opacity: 0, y: 140, scale: 0.88 }, { opacity: 1, y: -14, scale: 1.02, duration: 0.46, ease: 'expo.out' }, 4.20);
    tl.fromTo('#pc-3', { opacity: 0, y: 120, x: 90, rotation: 6, scale: 0.88 }, { opacity: 1, y: 0, x: 0, rotation: 1.6, scale: 1, duration: 0.46, ease: 'expo.out' }, 4.36);
    tl.fromTo('#ps-1', { xPercent: -120 }, { xPercent: 210, duration: 0.56, ease: 'power2.out' }, 4.46);
    tl.fromTo('#ps-2', { xPercent: -120 }, { xPercent: 210, duration: 0.56, ease: 'power2.out' }, 4.62);
    tl.fromTo('#ps-3', { xPercent: -120 }, { xPercent: 210, duration: 0.56, ease: 'power2.out' }, 4.78);
    tl.to(['#pc-1', '#pc-2', '#pc-3'], { opacity: 0, y: -40, duration: 0.24, ease: 'power2.in', stagger: 0.04 }, 5.96);

    // SCENE 4 — Split Portra 400 Color-Grade Wipe (6.2 -> 8.35s)
    tl.fromTo('#s4-box', { opacity: 0, scale: 0.94, y: 36 }, { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'expo.out' }, 6.24);
    tl.fromTo('#s4-graded-wrap', { clipPath: 'inset(0 82% 0 0)' }, { clipPath: 'inset(0 18% 0 0)', duration: 1.15, ease: 'power3.inOut' }, 6.56);
    tl.fromTo('#s4-divider', { x: 252 }, { x: 1148, duration: 1.15, ease: 'power3.inOut' }, 6.56);
    tl.to('#s4', { opacity: 0, scale: 0.98, duration: 0.16, ease: 'power2.in' }, 8.16);

    // SCENE 5 — Obsidian Metrics Drop (8.3 -> 10.25s)
    tl.fromTo('#st-a', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }, 8.34);
    tl.fromTo('#st-b', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }, 8.54);
    tl.fromTo('#st-c', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }, 8.74);
    tl.to('#s5', { opacity: 0, duration: 0.16, ease: 'power2.in' }, 10.06);

    // SCENE 6 —发布会 Wordmark Hold (10.2 -> 12.0s, STILL >= 1.2s per R1!)
    tl.fromTo('#s6-mark', { opacity: 0, scale: 0.92, y: 24 }, { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'expo.out' }, 10.22);
    tl.fromTo('#s6-sub', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out' }, 10.42);
    tl.fromTo('#s6-url', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.30, ease: 'power3.out' }, 10.58);

    window.__timelines['slab12'] = tl;
  </script>
</body>
</html>`;

writeFileSync(join(outDir, 'index.html'), html, 'utf8');
writeFileSync(join(outDir, 'hyperframes.json'), JSON.stringify({ name: 'reelpress-slab-launch', entry: 'index.html', width: W, height: H, fps: FPS }, null, 2), 'utf8');
console.log('[SLAB LAUNCH] Built 12s 1920x1080 60fps composition at', join(outDir, 'index.html'));
