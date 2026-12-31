---
name: hero-fan-edit
description: Beat-synced superhero & cinema fan-edit workflow (Doomsday Emerald, Cosmic Gold, Noir Vigilante, Velocity Action) with decaying impact shakes, micro-flash hits, unified film CC, CC0 SFX layering, non-destructive vertical/scope framing, and -14 LUFS mastering. Use only on footage and music you own or have rights to.
---

# Hero Fan-Edit Skill

Replicates the **core repeatable layers** of high-impact superhero / trailer fan edits (*Avengers: Doomsday*, character hype cuts, sports/anime tributes) using zero-GPU local FFmpeg + CC0 SFX — reusable on any clip you own or have permission to edit.

## The 4 Original Presets (`presets.json`)
| Preset ID | Look & Energy | Scope Bars Default |
| :--- | :--- | :--- |
| `doomsday-emerald` | Dark Latverian emerald shadows, cold metallic highlights, slow-burn sting → sub-boom drops | Yes (`2.39:1`) |
| `cosmic-gold` | Warm amber-gold glow, deep teal shadows, orchestral swells | Yes (`2.39:1`) |
| `noir-vigilante` | High-contrast monochrome silver, 35mm grain, heavy impact drops | Yes (`2.39:1`) |
| `velocity-action` | Punchy red/blue separation, tight aggressive decaying shakes + micro-flashes | No (full-frame) |
| `midnight-drift` | Cars/bikes/night Reels: cool asphalt shadows, crimson brake-light pop, tight phonk-ready shakes | No (full-frame) |

## Multi-Shot Trailer Montage (`hero-montage.mjs`) — **Use This for Real Fan Edits!**
For actual trailer/fan edits (multiple distinct scenes, speed ramps, silence drop, driving music + SFX, and bold title slam), use **`scripts/hero-montage.mjs`** with a JSON shot plan instead of running a filter over one linear clip:
```powershell
node scripts/hero-montage.mjs --plan montage-plan.json --out final.mp4 --qa
```
Each shot supports `file`, `start`, `dur`, `speed` (real speed ramp/slomo), `zoom`, `shake`, `shakeAmp`, `flash`, `flashPeak`, `fadeIn`, plus `{ "type": "black", "dur": 0.35 }` silence drops and `{ "type": "title", "title": "DOOMSDAY.", "subtitle": "...", "accent": "#1DB954" }` PIL-rendered title slams.

## Quick Single-Clip Pass (`hero-fan-edit.mjs`)
```powershell
# 16:9 widescreen Doomsday Emerald edit with scope bars, CC0 SFX, and 2x2 QA strip
node scripts/hero-fan-edit.mjs --input raw.mp4 --out out-doom.mp4 --preset doomsday-emerald --sfx --qa

# 9:16 vertical reel (non-destructive dark blurred backdrop for wide inputs — never blind-crops text/faces!)
node scripts/hero-fan-edit.mjs --input raw.mp4 --out out-vert.mp4 --preset velocity-action --aspect 9:16 --sfx --qa

# Plug straight into worker.mjs for automated queue rendering
$env:RENDER_CMD = "node D:\reelpress-repo\scripts\hero-fan-edit.mjs --preset doomsday-emerald --sfx"
```

## 6-Layer Architecture (What This Script Automates)
1. **Audio RMS Beat-Peak Map:** Decodes `8kHz` mono PCM and extracts the top spaced energy peaks (`>= 1.8s` apart, max `6` impacts per clip).
2. **Non-Destructive Framing:** Wide `16:9` → `9:16` keeps the full original frame over a fast `270×480` blurred dark backdrop (zero blind `3.16×` crop slicing faces or text). Optional `--scope` adds clean `2.39:1` cinema letterbox bars.
3. **Decaying Impact Shake:** `6%` overscan + time-gated damped sine shake (`exp(-dt * decay) * sin(dt * 78)`) strictly on detected beat hits (`0.24–0.28s` decay — zero constant shaky cam).
4. **2-Frame Exposure Flash:** `eq=brightness=...:eval=frame` decaying over `0.08–0.10s` on those same beat drops.
5. **Unified Cinema CC + Grain + Vignette:** Calibrated S-curve + hue balance that preserves deep blacks (never double-stacks milky gamma).
6. **Layered CC0 SFX + `-14 LUFS`:** Aligns `cc0-dark-sting` / `cc0-riser-short` / `cc0-deep-boom` from `sfx/` onto the actual detected beat peaks, slightly softens source audio (`0.88`), and normalizes cleanly to `-14 LUFS`.

## Honest Limits (What Still Needs AE / Resolve / Human Selection)
- **True Roto Brush 3.0 masking** (3D text passing *behind* a moving hero) and **creative multi-movie story match cuts** are not automated here.
- **Complex fight-scene optical-flow slow-mo** (`Twixtor + RSMB`) still outperforms FFmpeg `minterpolate` — keep source clips at `60 fps` for cleanest ramps.
- **Copyright hygiene:** Never bundle, commit, or distribute copyrighted Marvel/movie footage or commercial songs.
