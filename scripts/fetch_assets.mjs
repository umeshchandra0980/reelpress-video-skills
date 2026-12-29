#!/usr/bin/env node
/**
 * Real editorial asset fetcher for D:/reel-skills (ZERO smiling emojis, ZERO AI clipart).
 *  - icon <lucide-name> <out.svg> [hexColor]       -> Iconify Lucide crisp vector SVG (0 keys)
 *  - photo "<query>" <out.jpg>                     -> Wikimedia Commons real photo (0 keys)
 *  - pexels "<query>" <out.jpg>                    -> Pexels HD stock photo (requires PEXELS_API_KEY)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const [mode, arg1, arg2, arg3] = process.argv.slice(2);
if (!mode || !arg1 || !arg2) {
  console.error('Usage:\n  node fetch_assets.mjs icon <lucide-name> <out.svg> [#color]\n  node fetch_assets.mjs photo "<query>" <out.jpg>\n  node fetch_assets.mjs pexels "<query>" <out.jpg>');
  process.exit(2);
}

const outPath = resolve(arg2);
mkdirSync(dirname(outPath), { recursive: true });
const UA = 'FramecutReelSkills/1.0 (https://github.com/umeshchandra0980/cutlass)';

async function fetchIcon(name, color = '#111111') {
  const safeColor = encodeURIComponent(color);
  const url = `https://api.iconify.design/lucide/${encodeURIComponent(name)}.svg?color=${safeColor}&width=128&height=128`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Iconify HTTP ${res.status} for lucide/${name}`);
  const svg = await res.text();
  if (!svg.includes('<svg')) throw new Error(`Invalid SVG returned for ${name}`);
  writeFileSync(outPath, svg, 'utf8');
  console.log(`ICON_SAVED ${outPath} (${svg.length} bytes)`);
}

async function fetchWikimediaPhoto(query) {
  // Try Openverse (CC0/CC real photography, zero API key) first for natural multi-word queries,
  // then fall back to Wikimedia Commons.
  const ovUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=8&license_type=commercial`;
  try {
    const ovRes = await fetch(ovUrl, { headers: { 'User-Agent': UA } });
    if (ovRes.ok) {
      const ov = await ovRes.json();
      const hit = (ov?.results || []).find((r) => r.url && (r.width || 800) >= 600);
      if (hit) {
        const imgRes = await fetch(hit.url, { headers: { 'User-Agent': UA } });
        if (imgRes.ok) {
          const buf = Buffer.from(await imgRes.arrayBuffer());
          if (buf.length > 5000) {
            writeFileSync(outPath, buf);
            console.log(`PHOTO_SAVED ${outPath} (${(buf.length / 1024).toFixed(1)} KB) [Openverse] <- ${hit.title || query}`);
            return;
          }
        }
      }
    }
  } catch {}

  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*` +
    `&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(query)}` +
    `&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Wikimedia HTTP ${res.status}`);
  const json = await res.json();
  const pages = Object.values(json?.query?.pages || {});
  const good = pages
    .map((p) => ({ title: p.title, info: p.imageinfo?.[0] }))
    .filter((x) => x.info && /^image\/(jpeg|png|webp)$/.test(x.info.mime) && x.info.width >= 500);
  if (!good.length) throw new Error(`No suitable photos found for "${query}"`);
  const pick = good[0];
  const imgUrl = pick.info.thumburl || pick.info.url;
  const imgRes = await fetch(imgUrl, { headers: { 'User-Agent': UA } });
  if (!imgRes.ok) throw new Error(`Image download HTTP ${imgRes.status}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  writeFileSync(outPath, buf);
  console.log(`PHOTO_SAVED ${outPath} (${(buf.length / 1024).toFixed(1)} KB) [Wikimedia] <- ${pick.title}`);
}

async function fetchPexelsPhoto(query) {
  const key = process.env.PEXELS_API_KEY;
  if (!key) throw new Error('Set PEXELS_API_KEY env var first (free at pexels.com/api)');
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=5&orientation=portrait`;
  const res = await fetch(url, { headers: { Authorization: key, 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Pexels HTTP ${res.status}`);
  const json = await res.json();
  const photo = json?.photos?.[0];
  if (!photo) throw new Error(`No Pexels results for "${query}"`);
  const imgUrl = photo.src.large2x || photo.src.large || photo.src.original;
  const imgRes = await fetch(imgUrl, { headers: { 'User-Agent': UA } });
  if (!imgRes.ok) throw new Error(`Pexels image HTTP ${imgRes.status}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  writeFileSync(outPath, buf);
  console.log(`PEXELS_SAVED ${outPath} (${(buf.length / 1024).toFixed(1)} KB) by ${photo.photographer}`);
}

(async () => {
  if (mode === 'icon') await fetchIcon(arg1, arg3 || '#111111');
  else if (mode === 'photo') await fetchWikimediaPhoto(arg1);
  else if (mode === 'pexels') await fetchPexelsPhoto(arg1);
  else throw new Error(`Unknown mode: ${mode}`);
})().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
});
