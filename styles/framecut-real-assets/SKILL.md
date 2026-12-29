---
name: framecut-real-assets
description: Fetch real CC0/public-domain editorial photos (Wikimedia Commons / Openverse) and crisp vector line icons (Iconify Lucide) — ZERO API keys, ZERO smiling emojis, ZERO fake AI icons.
tools: fetch_assets.mjs
---

# Framecut Real Assets Skill (Real Photos & Editorial Vector Icons)

How real editors source props like **a study book**, **a cricket bat**, **a vintage newspaper**, or **clean minimal icons** — without smiling emojis or AI clipart.

## Usage (Zero API Keys Required)
```powershell
# Download crisp monochrome Lucide SVG icon (e.g. book-open, target, trophy, code-2)
node D:\reel-skills\fetch_assets.mjs icon book-open D:\reel-skills\work\assets\book.svg "#111111"

# Search & download real high-res photo from Wikimedia Commons (public domain / CC)
node D:\reel-skills\fetch_assets.mjs photo "open study book desk" D:\reel-skills\work\assets\study-book.jpg

# Optional: fetch modern stock photo via Pexels (set $env:PEXELS_API_KEY)
node D:\reel-skills\fetch_assets.mjs pexels "cricket player" D:\reel-skills\work\assets\cricket.jpg
```

## Pairing Rules
- Style fetched photos inside `kinetic-doc` / `paper-collage` as **archive prints**: B&W (`filter: grayscale(1) contrast(1.12)`), clean white border (`padding: 12px; background: #F4F3EF`), soft drop shadow, subtle `-2°` to `2°` tilt.
- Keep SVG icons clean & small (`56–96px`, single color `#111111`, `#F4F3EF`, or `#D63A2F`).
- Never leave broken/watermarked images in the frame; always verify the downloaded file size > 5 KB (photo) or > 200 bytes (SVG).
