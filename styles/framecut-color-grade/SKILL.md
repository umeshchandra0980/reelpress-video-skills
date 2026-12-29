---
name: framecut-color-grade
description: Zero-GPU cinematic color grading skill using real .cube 3D LUTs and skin-safe FFmpeg film curves (replaces heavy CUDA diffusion repos like VideoColorGrading).
tools: ffmpeg
---

# Framecut Color Grade Skill (Zero-GPU, Fast, Skin-Safe)

Use this skill whenever a clip looks flat, washed out, too warm/cool, or needs a consistent film look — without PyTorch, CUDA, or giant model downloads.

## Golden Rules
- **Keep human skin tones natural** on talking-head reels (subtle grade only; never crush blacks or crank saturation past `1.08`).
- Use stronger film looks on **B-roll / stock photos / paper inserts**, NOT raw talking-head faces unless explicitly asked.
- Always work in `yuv420p` (`bt709`) so Instagram/TikTok/YouTube match preview colors.

## 6 Ready-to-Use FFmpeg Film Presets (Copy Directly)
1. **Clean Natural (Default Talking Head)**
   ```text
   eq=contrast=1.04:saturation=1.02:brightness=0.0
   ```
2. **Kodak Portra 400 Inspired (Warm Soft Skin)**
   ```text
   colorbalance=rs=0.03:gs=0.01:bs=-0.03:rm=0.02:gm=0.01:bm=-0.01:rh=0.03:gh=0.02:bh=-0.02,eq=contrast=1.05:saturation=1.04:gamma=1.02
   ```
3. **Editorial Crisp (Clean White / Studio)**
   ```text
   curves=all='0/0.02 0.25/0.23 0.75/0.78 1/0.98',eq=contrast=1.03:saturation=0.96
   ```
4. **Vision3 500T Inspired (Moody Teal-Amber B-Roll)**
   ```text
   colorbalance=rs=-0.06:gs=-0.02:bs=0.06:rh=0.05:gh=0.02:bh=-0.04,eq=contrast=1.10:saturation=1.06
   ```
5. **B&W Archive Documentary (For `kinetic-doc` B-Roll Inserts)**
   ```text
   hue=s=0,curves=all='0/0.04 0.5/0.50 1/0.94',noise=alls=6:allf=t
   ```
6. **Real `.cube` 3D LUT (Any Free/Custom LUT File)**
   ```text
   lut3d=file='D\:/reel-skills/luts/look.cube':interp=tetrahedral
   ```

## Verify
Always check a before/after frame pair (side-by-side PNG via `ffmpeg -filter_complex hstack`) for clipped highlights, crushed shadows, or orange/green skin shift before rendering the whole video.
