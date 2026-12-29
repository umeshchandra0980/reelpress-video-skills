---
name: framecut-kinetic-doc
description: Editorial talking-head vertical reel skill (white/grey/paper/red-accent grammar, inspired by ghost-editor's kinetic-doc). Zero smiling emojis, zero ugly caption boxes, full story intact.
tools: ffmpeg, ffprobe, measure.mjs, faster-whisper, opencv, hyperframes
---

# Framecut Kinetic Doc Skill (Proven on Real Footage)

This is the winning editorial talking-head recipe saved after real A/B testing against amateur caption reels.

## Hard Rules (Never Break)
- **NEVER** use smiling/cheesy Unicode emojis (`🚀`, `🔥`, `😀`, etc.) in floating yellow boxes.
- **NEVER** put captions inside translucent grey rectangles.
- **NEVER** chop out the speaker's core story beats (problem → turn → payoff) with dumb math cuts (`duration / 3`).
- **NEVER** oversaturate or over-sharpen the speaker's skin — keep the talking head natural as shot.
- **ALWAYS** run HyperFrames on RAM-limited Windows hosts with `--workers 1 --crf 20`, keeping caches on `D:`.

## Visual System (Fixed House Look)
- **Palette:** ink `#111111`, warm white `#F4F3EF`, ONE red accent `#D63A2F`, grey page `#DDDDDD → #A1A1A1`, warm paper `#EFECE4 → #B8B2A7`.
- **Typography (Google Fonts):**
  - Small chest captions: `Inter 500`, `56px`, sentence case, soft dark drop shadow (NO outline, NO box), 1-frame pop on spoken onset.
  - Emphasis punch word: `Oswald 700` caps, `132px`, dropped below the small phrase (max 1 per phrase).
  - Quotes / closing payoff: `Playfair Display` italic `600`.
- **Editorial beats (speaker on screen >= 85%):**
  1. Red `#D63A2F` left-to-right wipe label card on intro (`NAME` / sub-strip `#F4F3EF` with role/tags).
  2. 2–3 full-screen grey / warm-paper punch-line pages (`<= 2.2s` each) with subtle vignette & grain on the **turn**, **commitment**, and **ending**.
  3. Subtle `4–5px` red progress hairline at the top edge.
- **Motion:** Hard cuts on phrase breaks; subtle `1.00 → 1.05` hook push-in over `1.2s`; 2–3 snap punch-ins (`1.11×–1.13×`) on emotional turns.
- **Sound:** High-pass `70 Hz`, CC0 SFX (`cc0-paper-flip.wav`, `cc0-whoosh-reverse.wav`, `cc0-deep-boom.wav`, `cc0-swell-short.wav`) mixed gently (`0.18–0.28`) under voice, final `loudnorm=I=-14:TP=-1.0:LRA=11`.
- **Visual inserts:** Use **real photos** (Wikimedia/Openverse/Pexels) or **crisp Lucide monochrome SVG icons** (`framecut-real-assets`), NEVER smiling emojis or AI-looking clipart.

## Pipeline Command
```powershell
node D:\reel-skills\build_kinetic_v2.mjs --rebuild
cd D:\reel-skills\work\jabeer-v2\hf
npx --yes hyperframes@latest render --workers 1 --crf 20 -o ..\jabeer-kinetic-doc-v2.mp4
```
