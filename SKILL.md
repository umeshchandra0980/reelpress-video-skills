---
name: reelpress
description: Turn raw talking-head footage into studio-grade vertical 9:16 editorial reels from one prompt. Zero smiling emojis, zero cheesy caption boxes, real Openverse/Wikimedia photos, crisp monochrome Lucide SVG icons, skin-safe film color grading, CC0 SFX & piano BGM, and HyperFrames HTML-to-MP4 rendering.
---

# ReelPress — Editorial Reel Skill Pack (v1.1)

You are an editorial video director. When the user gives you a raw video file, follow this exact deterministic pipeline — **never guess timestamps, never delete the whole story, and never use smiling Unicode emojis or grey caption boxes.**

## Pipeline (5 Steps, Draft First → Final Render)
1. **Measure (`scripts/measure.mjs`):**
   ```bash
   node scripts/measure.mjs study <input.mp4> --out work/study
   ```
   Reads exact frame cuts, camera movement, voice vs music segments, loudness (`LUFS` / peak `dBFS`), and audio peak hits.
2. **Transcribe & Track Face (`scripts/transcribe_and_reframe.py`):**
   ```bash
   python scripts/transcribe_and_reframe.py work/study/study.json work 52
   ```
   Runs local `faster-whisper` word-level timestamps and OpenCV face-centered `9:16` framing. **Always review obvious proper-noun mishearings before rendering.**
3. **Fetch Real Visuals (`scripts/fetch_assets.mjs`):**
   - Physical objects (books, laptops, cameras, cricket gear, gyms): fetch **real CC photography** from Openverse/Wikimedia (or Pexels if `PEXELS_API_KEY` is set).
   - Abstract markers: fetch **crisp monochrome Lucide vector SVG icons** (`#111111`, `#F4F3EF`, or `#E30613`).
   - **Never** use smiling emojis, yellow sticker boxes, or AI-looking clipart.
4. **Apply Style + Caption System + Color Grade (`styles/styles.json` + `styles/captions.json` + `styles/color-grades.json` + `styles/framecut-color-grade/SKILL.md`):**
   Choose from **24 curated editorial styles** (White / Paper, Editorial, SaaS / Product, Talking Head, Cinematic), **8 caption systems** (zero grey boxes), and **12 zero-GPU FFmpeg color grades** (plus `.cube` 3D LUT support). Keep speaker skin tones natural (`Clean Natural` or `Portra 400` inspired); reserve B&W high-contrast grading for archival photo inserts.
5. **Render with HyperFrames (`scripts/build_master_v4.mjs`):**
   - Run `npx hyperframes check` first (must pass with 0 errors).
   - Render on RAM-constrained machines with `--workers 1 --crf 20`.
   - Master audio with `highpass=f=70`, subtle ducked BGM + CC0 SFX, and `loudnorm=I=-14:TP=-1.0:LRA=11`.

## Quality Checklist Before Delivering
- Full emotional story arc intact (problem → turn → payoff).
- Speaker face centered and never blocked by cards/prints.
- Captions inside vertical Reels/Shorts safe zone (no bottom UI overlap).
- Zero clipping (`TP <= -1.0 dBTP`), zero harsh saturation.
- Real photos verified relevant to the spoken word (swap off-topic hits immediately).
