# ReelPress — Local-First Editorial Reel & Agent Video Skills

Drop-in **local-first video editing skill pack** for **Claude Code, Codex, Cursor, and Antigravity**.

Turn raw talking-head footage into clean, studio-grade vertical `9:16` editorial reels — **zero render credits, zero smiling Unicode emojis, zero grey caption boxes**, real CC photography, crisp monochrome Lucide SVG icons, zero-GPU FFmpeg film color grades, CC0 SFX, and `-14 LUFS` loudness mastering.

> **Live Showcase & Interactive Prompt Library:** `https://umeshchandra0980.github.io/reelpress-video-skills/`

## What's Included in This Repo (100% Commercial-Safe)
- **`SKILL.md`** — Drop-in agent editing pipeline (Measure → Transcribe & Face-Reframe → Real Assets → Style & Grade → HyperFrames Render).
- **`styles/styles.json`** — **24 curated editorial styles** (`White / Paper`, `Editorial`, `SaaS / Product`, `Talking Head`, `Cinematic`).
- **`styles/captions.json`** — **8 micro-typography caption systems** (zero grey boxes).
- **`styles/color-grades.json`** — **12 zero-GPU FFmpeg film color grades** + `.cube` 3D LUT recipe.
- **`styles/framecut-*/`** — 4 focused sub-skills (`kinetic-doc`, `white-editorial`, `color-grade`, `real-assets`).
- **`scripts/`**:
  - `measure.mjs` (MIT, `openfilm/video-remake` + `ffmpeg -i` fallback) — cut, camera, voice, peak & LUFS measurement.
  - `transcribe_and_reframe.py` — local `faster-whisper` word timestamps + OpenCV face-centered `9:16` crop.
  - `fetch_assets.mjs` — zero-key Openverse / Wikimedia CC photos + Iconify Lucide SVGs (optional `PEXELS_API_KEY`).
  - `build_master_v4.mjs` & `build_style_demos.mjs` — working HyperFrames `1080×1920` composition builders.
  - `setup-external-skills.ps1` / `setup-external-skills.sh` — 1-command shallow installer for companion MIT / Apache-2.0 skills.
- **`sfx/`** — 8 verified **CC0** sound effects (paper flip/riffle, reverse whoosh, deep boom, swell, riser, dark/piano stings).
- **`docs/`** — Static showcase site (GitHub Pages) with real rendered vertical demo MP4s, category filters, live search, and 1-click Copy Prompt buttons.

> **Music note:** No third-party MP3 BGM loop is committed to this public repo so licensing stays 100% clean. Drop your own verified CC0 piano/ambient loop into `music/` if desired.

## Companion MIT & Apache-2.0 Video Skills (Installed via Script, Not Vendored)
Rather than copying gigabytes of upstream repositories into this repo, run `scripts/setup-external-skills.ps1` (Windows) or `bash scripts/setup-external-skills.sh` (macOS/Linux) to shallow-clone them cleanly with full upstream attribution:

| Repo | License | Strength |
| :--- | :--- | :--- |
| [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) | Apache-2.0 | 124 shot recipe cards, beat sync, sound design & Motion Workbench |
| [Leonxlnx/cinetic](https://github.com/Leonxlnx/cinetic) | MIT | Launch films, motion design studies, typography & pacing review (`tempo.py`) |
| [doorlessai/explainer-video](https://github.com/doorlessai/explainer-video) | MIT | 134 visual styles (Vox, Kurzgesagt, Fern, 3Blue1Brown) in Three.js & Canvas |
| [doorlessai/stickman-video-director](https://github.com/doorlessai/stickman-video-director) | MIT | Script → animated stickman faceless Shorts/TikToks *(large repo ~2.2 GB)* |
| [tt-a1i/archify](https://github.com/tt-a1i/archify) | Apache-2.0 | Interactive architecture diagrams, Story video & PR walkthroughs |
| [kurbaitaev/ghost-editor](https://github.com/kurbaitaev/ghost-editor) | MIT | Talking-head editing workflow + CC0 SFX |
| [openfilm/video-remake](https://github.com/openfilm/video-remake) | MIT | Structural shot & loudness analysis (`measure.mjs`) |

*Deliberately excluded from this repo:* `OpenMontage` (`AGPL-3.0`) and `lemo-opuscar` documentation (`CC BY-NC 4.0`).

## Quick Start
```bash
# 1. Install companion open-source skills (optional)
bash scripts/setup-external-skills.sh ./external-skills   # or .\scripts\setup-external-skills.ps1

# 2. Measure, transcribe & reframe raw talking-head footage
node scripts/measure.mjs study raw.mp4 --out work/study
python scripts/transcribe_and_reframe.py work/study/study.json work 52

# 3. Fetch real CC photo + monochrome Lucide SVG icon
node scripts/fetch_assets.mjs photo "open book" work/assets/book.jpg
node scripts/fetch_assets.mjs icon book-open work/assets/book.svg "#111111"

# 4. Build & render vertical 9:16 demos with HyperFrames
node scripts/build_style_demos.mjs swiss
npx hyperframes check
npx hyperframes render --workers 1 --crf 20 -o demo-swiss-grid.mp4
```

See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for all upstream credits and licenses.
