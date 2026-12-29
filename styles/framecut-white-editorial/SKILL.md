---
name: framecut-white-editorial
description: Minimal white, paper, and Swiss editorial reel styles (swiss-grid, paper-collage, tactile-paper, whiteboard, clean-os). Zero cheesy emojis, real photography and crisp vector icons only.
tools: hyperframes, fetch_assets.mjs, ffmpeg
---

# Framecut White & Editorial Styles Skill

When the user asks for clean **white / paper / minimalist / documentary** reels (NOT dark neon or emoji spam), pick one of these 5 verified grammars (all installed under `D:\reel-skills\skills\ghost-editor\recipes\`):

| Style | Background | Typography | Accent | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **`swiss-grid`** | Pure paper white `#F7F6F2` | `Inter` flush-left, clip-rect rise | 1 red `#D63A2F` | Structured breakdowns, numbered points, tech talks |
| **`paper-collage`** | Warm archive paper `#ECE6DA` | Editorial serif + bold grotesque | Red thread `#C83228` | Stories, history, essays with real photo cutouts |
| **`tactile-paper`** | Cream newsprint `#F1ECE1` | Newspaper serif + mono tags | Crimson marker | News, commentary, quotes, book/study insights |
| **`whiteboard`** | Clean matte white `#FAFAFA` | Hand-stroke SVG + clean labels | Black ink + 1 marker | Teaching, step-by-step explainers, formulas |
| **`clean-os`** | Soft Apple off-white `#F5F5F7` | `Inter` / SF-style crisp UI | Subtle blue `#0071E3` | App demos, workflows, side-by-side screens |

## Asset Rule (How Real Editors Source Visuals)
- **Physical concepts** (*"study book"*, *"cricket bat"*, *"laptop"*, *"stadium"*, *"running"*):
  Use **real high-res photography** from `fetch_assets.mjs` (Wikimedia Commons / Openverse CC0 — zero API key!) or **free Pexels/Pixabay stock** (if user adds a key).
- **Abstract concepts** (*"consistency"*, *"growth"*, *"focus"*, *"time"*, *"goal"*):
  Use **crisp monochrome SVG line icons** from **Iconify (`lucide:*`, `phosphor:*`, `tabler:*`)** — clean `1.75–2px` stroke, ink `#111111` or accent `#D63A2F`.
- **Banned:** smiling Unicode emojis, cartoonish yellow stickers, cheap AI clipart, grey caption boxes.

## Reference Repos (From `awesome-claude-video-skills`, `[SAFE]`)
- `kurbaitaev/ghost-editor` (installed locally)
- `charlie947/motion-graphics-skills` (installed locally)
- `0xS4N4TG/papercut-explainer` (vertical cut-paper explainer skills)
- `haiderfarooq3/paper-reel` (local cut-paper 9:16 reels, zero API keys)
- `SerenaMugua/news-documentary-video-skill` (vintage newspaper cutouts + charts)
- `pyang5166/gbro-collage-info` (halftone paper-collage infographics on HyperFrames)
- `kmilo93sd/agent-video-editor` (editing judgment + 128 CC0 sounds + 26 CC0 graphics)
