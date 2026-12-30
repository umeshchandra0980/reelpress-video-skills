const STYLES = [
  { id: "kinetic-doc", category: "Editorial", name: "Kinetic Doc", palette: ["#0A0A0A", "#F4F3EF", "#D63A2F", "#E6E1D6"], fonts: ["Inter", "Oswald", "Playfair Display"], grade: "Clean Natural", bestFor: "Personal stories, founder logs, talking-head essays", prompt: "Edit raw.mp4 using ReelPress in Kinetic Doc style: chest captions, bold Oswald punch words, red name wipe card, 3 warm-paper turn pages, CC0 SFX, -14 LUFS." },
  { id: "swiss-grid", category: "White / Paper", name: "Swiss Grid", palette: ["#EAE9E5", "#FFFFFF", "#111111", "#E30613"], fonts: ["Inter", "JetBrains Mono"], grade: "Editorial Crisp", bestFor: "Breakdowns, numbered lessons, tech & design reels", prompt: "Edit raw.mp4 using ReelPress in Swiss Grid style: 6-column modular white grid, flush-left Inter type, giant chapter numerals, single #E30613 accent." },
  { id: "archive-lighttable", category: "White / Paper", name: "Archive Light Table", palette: ["#F4F6F8", "#FFFFFF", "#111111", "#E30613"], fonts: ["Inter", "JetBrains Mono", "Oswald"], grade: "B&W Archive Inserts", bestFor: "Case studies, histories, real-photo contact sheets", prompt: "Edit raw.mp4 using ReelPress in Archive Light Table style: cool backlit contact sheet, crop corners, real Openverse B&W photo prints, Lucide SVG icons." },
  { id: "clean-editorial", category: "White / Paper", name: "Clean Editorial", palette: ["#F5F5F7", "#FFFFFF", "#111111", "#2563EB"], fonts: ["Inter", "JetBrains Mono"], grade: "Editorial Crisp", bestFor: "App demos, tutorials, crisp studio walkthroughs", prompt: "Edit raw.mp4 using ReelPress in Clean Editorial style: airy off-white framing, crisp labels, subtle zooms, zero visual clutter." },
  { id: "paper-manifesto", category: "White / Paper", name: "Paper Manifesto", palette: ["#EFECE4", "#E6E1D6", "#111111", "#D63A2F"], fonts: ["Playfair Display", "Inter", "JetBrains Mono"], grade: "Portra 400", bestFor: "Quotes, reflections, mindset & book insights", prompt: "Edit raw.mp4 using ReelPress in Paper Manifesto style: warm archival paper pages, Playfair italic payoff, Portra 400 grade, ducked piano bed." },
  { id: "portra-film", category: "Cinematic", name: "Portra 400 Film", palette: ["#161412", "#F4EFE6", "#D97757", "#8C857A"], fonts: ["Inter", "Oswald"], grade: "Portra 400", bestFor: "Lifestyle reels, fitness journeys, warm talking heads", prompt: "Edit raw.mp4 using ReelPress with Portra 400 warm skin-safe color grade, subtle vignette, CC0 SFX, and -14 LUFS audio normalization." },
  { id: "quiet-luxury", category: "Cinematic", name: "Quiet Luxury", palette: ["#F2EFE9", "#DDD5C8", "#2B2622", "#8C7B6B"], fonts: ["Playfair Display", "Inter"], grade: "Muted Neutral", bestFor: "Fashion, interiors, premium lifestyle & hospitality", prompt: "Edit raw.mp4 using ReelPress in Quiet Luxury style: slow 2-4s breathing cuts, muted warm earth grade, tiny corner serif titles, ample negative space." },
  { id: "magazine-lookbook", category: "Editorial", name: "Magazine Lookbook", palette: ["#FAF8F4", "#181715", "#C84B31", "#CFCAC0"], fonts: ["Playfair Display", "Inter", "JetBrains Mono"], grade: "Editorial Crisp", bestFor: "Brand stories, product drops, visual essays", prompt: "Edit raw.mp4 using ReelPress in Magazine Lookbook style: asymmetric print layout, overlapping real photo frames, editorial headlines and pull-quotes." },
  { id: "found-footage-doc", category: "Editorial", name: "Found Footage Doc", palette: ["#0E1012", "#E6E4DC", "#FF3B30", "#6B7280"], fonts: ["JetBrains Mono", "Inter"], grade: "Vision3 500T", bestFor: "Mini-docs, behind-the-scenes, late-night storytelling", prompt: "Edit raw.mp4 using ReelPress in Found Footage Doc style: crisp timestamp/location tags, subtle viewfinder hairlines, raw voice + ambient room SFX." },
  { id: "newspaper-frontpage", category: "White / Paper", name: "Newspaper Front Page", palette: ["#F1ECE1", "#1B1A18", "#9E2A2B", "#D8D1C2"], fonts: ["Playfair Display", "JetBrains Mono", "Inter"], grade: "B&W Archive Inserts", bestFor: "Commentary, news recaps, book/article breakdowns", prompt: "Edit raw.mp4 using ReelPress in Newspaper Front Page style: cream newsprint columns, ruled headlines, real B&W cutout photos, crimson marker underlines." },
  { id: "polaroid-memory", category: "White / Paper", name: "Polaroid Memory Wall", palette: ["#F4F1EA", "#FFFFFF", "#22201E", "#D63A2F"], fonts: ["Inter", "Playfair Display"], grade: "Portra 400", bestFor: "Travel recaps, year-in-review, personal milestones", prompt: "Edit raw.mp4 using ReelPress in Polaroid Memory Wall style: white instant-photo frames drifting onto paper with soft shadows, handwritten-style dates, shutter SFX." },
  { id: "paper-cutout-collage", category: "White / Paper", name: "Paper Cutout Collage", palette: ["#ECE6DA", "#FFFFFF", "#151515", "#C83228"], fonts: ["Oswald", "Playfair Display", "Inter"], grade: "Warm Matte", bestFor: "Explainers, cultural essays, story-driven shorts", prompt: "Edit raw.mp4 using ReelPress in Paper Cutout Collage style: layered real-photo cutouts, subtle paper texture, drawn red connecting thread, crisp captions." },
  { id: "whiteboard-sketch", category: "White / Paper", name: "Whiteboard Explainer", palette: ["#FAFAFA", "#111111", "#2563EB", "#E5E7EB"], fonts: ["Inter", "JetBrains Mono"], grade: "Clean Natural", bestFor: "Teaching, coding concepts, math & mental models", prompt: "Edit raw.mp4 using ReelPress in Whiteboard Explainer style: split-screen matte white top board with live SVG stroke diagrams and talking head below." },
  { id: "blueprint-spec", category: "SaaS / Product", name: "Blueprint Spec", palette: ["#F3F5F8", "#101828", "#0B5FFF", "#D0D7DE"], fonts: ["JetBrains Mono", "Inter"], grade: "Editorial Crisp", bestFor: "Engineering deep dives, architecture, hardware specs", prompt: "Edit raw.mp4 using ReelPress in Blueprint Spec style: crisp technical grid, dimension hairlines, monospace callouts, single cobalt accent." },
  { id: "glass-ui-launch", category: "SaaS / Product", name: "Glass UI Launch", palette: ["#F5F5F7", "#FFFFFF", "#0F172A", "#6366F1"], fonts: ["Inter", "JetBrains Mono"], grade: "Editorial Crisp", bestFor: "SaaS product launches, AI tool promos, app reveals", prompt: "Edit raw.mp4 using ReelPress in Glass UI Launch style: frosted glass product cards, physics spring easing, crisp cursor clicks, grid-locked headlines." },
  { id: "voless-kinetic-open", category: "SaaS / Product", name: "VO-less Kinetic Opener", palette: ["#0B0B0D", "#FFFFFF", "#E30613", "#27272A"], fonts: ["Oswald", "Inter", "JetBrains Mono"], grade: "High Contrast", bestFor: "Muted social feeds, 10-15s startup launch hooks", prompt: "Edit raw.mp4 using ReelPress in VO-less Kinetic Opener style: tight beat-synced variable-weight type opening first 5s before transitioning into footage." },
  { id: "tech-diagram-2d3d", category: "SaaS / Product", name: "2D/3D Flow Clarity", palette: ["#FFFFFF", "#0F172A", "#10B981", "#E2E8F0"], fonts: ["Inter", "JetBrains Mono"], grade: "Clean Natural", bestFor: "APIs, pipelines, AI agent workflows, B2B demos", prompt: "Edit raw.mp4 using ReelPress in 2D/3D Flow Clarity style: clean node-and-arrow diagrams showing invisible workflows, isometric card tilts, calm easing." },
  { id: "hype-tech-spot", category: "SaaS / Product", name: "Hype Tech Spot", palette: ["#08080A", "#F8FAFC", "#F59E0B", "#3F3F46"], fonts: ["Oswald", "Inter"], grade: "Teal Amber Contrast", bestFor: "Category-defining launches, feature drops, trailers", prompt: "Edit raw.mp4 using ReelPress in Hype Tech Spot style: fast transient-synced cuts, dramatic push-ins, deep boom SFX, crisp oversized metric hits." },
  { id: "data-story-bar", category: "SaaS / Product", name: "Data Story Bar", palette: ["#F8F8F6", "#111111", "#D63A2F", "#D1D5DB"], fonts: ["Inter", "JetBrains Mono", "Oswald"], grade: "Editorial Crisp", bestFor: "Finance, growth breakdowns, market comparisons", prompt: "Edit raw.mp4 using ReelPress in Data Story Bar style: animated SVG bar/line charts with hairline axes, tabular lining numerals, tick SFX." },
  { id: "founder-log", category: "Talking Head", name: "Founder Log", palette: ["#141414", "#F4F3EF", "#E30613", "#52525B"], fonts: ["Inter", "Oswald", "JetBrains Mono"], grade: "Clean Natural", bestFor: "Build-in-public updates, Day 1 vlogs, creator journals", prompt: "Edit raw.mp4 using ReelPress in Founder Log style: Day/Episode top bar, crisp lowercase chest captions, subtle punch-in zooms, natural skin tones." },
  { id: "podcast-cut", category: "Talking Head", name: "Podcast Vertical Cut", palette: ["#0C0C0E", "#FFFFFF", "#F59E0B", "#333338"], fonts: ["Inter", "Oswald"], grade: "Moody Soft", bestFor: "Interviews, debates, two-speaker clips, key insights", prompt: "Edit raw.mp4 using ReelPress in Podcast Vertical Cut style: face-centered framing, tight pause removal, clean 2-line captions, subtle speaker badge." },
  { id: "split-comparison", category: "Talking Head", name: "Split Comparison", palette: ["#F4F3EF", "#111111", "#16A34A", "#DC2626"], fonts: ["Inter", "Oswald", "JetBrains Mono"], grade: "Clean Natural", bestFor: "Before/after, do vs don't, tool showdowns", prompt: "Edit raw.mp4 using ReelPress in Split Comparison style: crisp vertical divider, left vs right labels, clean red/green micro-indicators, no emojis." },
  { id: "workout-energy", category: "Cinematic", name: "Athletic Pulse", palette: ["#09090B", "#F4F4F5", "#E30613", "#71717A"], fonts: ["Oswald", "JetBrains Mono"], grade: "High Contrast", bestFor: "Cricket, gym, running, sports motivation reels", prompt: "Edit raw.mp4 using ReelPress in Athletic Pulse style: crisp beat-locked cuts, subtle contrast punch, stark white Oswald reps/stats, boom transitions." },
  { id: "monochrome-essay", category: "Cinematic", name: "Monochrome Essay", palette: ["#0B0B0B", "#F0EFEA", "#FFFFFF", "#737373"], fonts: ["Playfair Display", "Inter", "JetBrains Mono"], grade: "B&W Archive Inserts", bestFor: "Deep reflections, poetry, cinema-style commentary", prompt: "Edit raw.mp4 using ReelPress in Monochrome Essay style: high-contrast black-and-white cinema grade, fine grain, centered serif titles, slow pacing." }
];

const CAPTIONS = [
  { id: "cap-chest-clean", name: "Chest Clean", fonts: "Inter 500", look: "Small white sentence-case phrase, soft shadow, ZERO box, 1-frame cut on onset.", bestFor: "Editorial, documentary, luxury" },
  { id: "cap-editorial-mix", name: "Editorial Mix", fonts: "Inter + Oswald Caps", look: "Quiet small lead-in line paired with 1 oversized heavy punch word underneath.", bestFor: "Talking-head stories, mindset" },
  { id: "cap-karaoke-word", name: "Word-Pulse Accent", fonts: "Inter 700", look: "2–3 words at a time; spoken word shifts cleanly from white to single signal accent.", bestFor: "High-retention Reels & Shorts" },
  { id: "cap-serif-italic", name: "Serif Whisper", fonts: "Playfair Display Italic", look: "Minimal centered italic serif with gentle blur-free fade in lower-middle safe zone.", bestFor: "Quiet luxury, quotes, poetry" },
  { id: "cap-mono-terminal", name: "Mono Index", fonts: "JetBrains Mono 600", look: "Flush-left uppercase micro-caption with hairline left rule and timestamp.", bestFor: "Tech, SaaS, engineering, docs" },
  { id: "cap-realestate-lux", name: "Property Luxe", fonts: "Playfair + Inter", look: "Spaced uppercase title + thin divider + crisp price/sq-ft metadata in safe bottom band.", bestFor: "Real estate, architecture, tours" },
  { id: "cap-swiss-strip", name: "Swiss Paper Strip", fonts: "Inter 700", look: "Crisp black type on solid white flush-left strip, zero border radius, sharp clip wipe.", bestFor: "Tutorials, breakdowns, news" },
  { id: "cap-noir-cinema", name: "Cinema Subtitle", fonts: "Inter 500 (tracked)", look: "Classic widescreen-inspired thin subtitle line with subtle letter-spacing & warm white ink.", bestFor: "Vlogs, travel, monochrome essays" }
];

const GRADES = [
  { id: "clean-natural", name: "Clean Natural", ffmpeg: "eq=contrast=1.04:saturation=1.02:brightness=0.0", use: "Default talking-head skin tone" },
  { id: "portra-400", name: "Portra 400 Inspired", ffmpeg: "colorbalance=rs=0.03:gs=0.01:bs=-0.03:rm=0.02:gm=0.01:bm=-0.01:rh=0.03:gh=0.02:bh=-0.02,eq=contrast=1.05:saturation=1.04:gamma=1.02", use: "Warm, soft, modern film skin" },
  { id: "editorial-crisp", name: "Editorial Crisp", ffmpeg: "curves=all='0/0.02 0.25/0.23 0.75/0.78 1/0.98',eq=contrast=1.03:saturation=0.96", use: "Clean white/studio reels" },
  { id: "muted-neutral", name: "Quiet Luxury Muted", ffmpeg: "eq=contrast=0.98:saturation=0.84:brightness=0.01,colorbalance=rs=0.02:bs=-0.02", use: "Architecture, fashion, calm vlogs" },
  { id: "vision3-500t", name: "Vision3 500T Inspired", ffmpeg: "colorbalance=rs=-0.06:gs=-0.02:bs=0.06:rh=0.05:gh=0.02:bh=-0.04,eq=contrast=1.10:saturation=1.06", use: "Moody night / teal-amber B-roll" },
  { id: "bw-archive", name: "B&W Archive", ffmpeg: "hue=s=0,curves=all='0/0.04 0.5/0.50 1/0.94',noise=alls=6:allf=t", use: "Photo prints & documentary inserts" },
  { id: "warm-matte", name: "Warm Matte Print", ffmpeg: "curves=all='0/0.06 0.25/0.26 0.75/0.76 1/0.95',colorbalance=rm=0.03:bm=-0.02,eq=saturation=0.94", use: "Paper collage & vintage storytelling" },
  { id: "high-contrast", name: "Punch Contrast", ffmpeg: "curves=all='0/0.0 0.25/0.19 0.75/0.82 1/1.0',eq=saturation=1.03", use: "Sports, gym, hype tech spots" },
  { id: "golden-hour", name: "Golden Hour", ffmpeg: "colorbalance=rm=0.05:gm=0.02:bm=-0.05:rh=0.06:bh=-0.04,eq=contrast=1.04:saturation=1.06", use: "Outdoor travel & lifestyle" },
  { id: "cool-studio", name: "Cool Daylight", ffmpeg: "colorbalance=rs=-0.03:bs=0.04:rh=-0.02:bh=0.03,eq=contrast=1.03:saturation=0.97", use: "SaaS desks, coding setups, tech" },
  { id: "silver-noir", name: "Silver Noir", ffmpeg: "hue=s=0,curves=all='0/0.0 0.28/0.18 0.72/0.86 1/0.98'", use: "Dramatic essays & cinema quotes" },
  { id: "bright-lift", name: "Bright Lift (Soft Natural)", ffmpeg: "eq=gamma=1.18:brightness=0.04:contrast=1.03:saturation=1.02,curves=all='0/0.02 0.25/0.34 0.55/0.63 1/0.98'", use: "Gently brightens dark indoor rooms; natural skin, not washed out" },
  { id: "keylight-warm", name: "Keylight Warm (+1 EV)", ffmpeg: "eq=gamma=1.24:brightness=0.05:contrast=1.05:saturation=1.00,colorbalance=rm=0.03:gm=0.01:bm=-0.02:rh=0.02:gh=0.01:bh=-0.01", use: "Soft studio-keylight look for underexposed talking heads" },
  { id: "custom-lut", name: "Custom .cube 3D LUT", ffmpeg: "lut3d=file='look.cube':interp=tetrahedral", use: "Drop any .cube LUT file" }
];

const CATEGORIES = ["All", "White / Paper", "Editorial", "SaaS / Product", "Talking Head", "Cinematic"];

const filterTabs = document.getElementById("filter-tabs");
const searchInput = document.getElementById("style-search");
const grid = document.getElementById("styles-grid");
const captionsGrid = document.getElementById("captions-grid");
const gradesGrid = document.getElementById("grades-grid");
const toast = document.getElementById("toast");

let activeCategory = "All";
let timer = null;

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showToast(text) {
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove("show"), 2000);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    showToast("Copy blocked by browser");
  }
}

function renderTabs() {
  filterTabs.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const count = cat === "All" ? STYLES.length : STYLES.filter((s) => s.category === cat).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn" + (cat === activeCategory ? " active" : "");
    btn.textContent = `${cat} (${count})`;
    btn.addEventListener("click", () => {
      activeCategory = cat;
      renderTabs();
      renderStyles();
    });
    filterTabs.appendChild(btn);
  });
}

function renderStyles() {
  const q = (searchInput.value || "").trim().toLowerCase();
  const filtered = STYLES.filter((s) => {
    const catOk = activeCategory === "All" || s.category === activeCategory;
    if (!catOk) return false;
    if (!q) return true;
    const hay = `${s.name} ${s.category} ${s.fonts.join(" ")} ${s.grade} ${s.bestFor} ${s.prompt}`.toLowerCase();
    return hay.includes(q);
  });

  grid.innerHTML = "";
  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "sub";
    empty.textContent = `No styles match "${searchInput.value.trim()}". Try "swiss", "paper", "saas", or "luxury".`;
    grid.appendChild(empty);
    return;
  }

  filtered.forEach((s) => {
    const card = document.createElement("article");
    card.className = "style-card";
    card.innerHTML = `
      <div class="style-cat">${esc(s.category)}</div>
      <div class="swatches">
        ${s.palette.map((c) => `<span class="swatch" style="background:${esc(c)}" title="${esc(c)}"></span>`).join("")}
      </div>
      <h3>${esc(s.name)}</h3>
      <div class="style-meta">${esc(s.fonts.join(" · "))} · ${esc(s.grade)}</div>
      <p>${esc(s.bestFor)}</p>
      <button class="copy-btn" type="button">Copy prompt</button>
    `;
    card.querySelector(".copy-btn").addEventListener("click", () => {
      copyText(s.prompt, `Copied ${s.name} prompt`);
    });
    grid.appendChild(card);
  });
}

function renderCaptions() {
  captionsGrid.innerHTML = "";
  CAPTIONS.forEach((c) => {
    const card = document.createElement("article");
    card.className = "mini-card";
    const prompt = `Use ReelPress caption system "${c.name}" (${c.fonts}): ${c.look} Best for: ${c.bestFor}.`;
    card.innerHTML = `
      <div class="mini-meta">${esc(c.fonts)}</div>
      <h4>${esc(c.name)}</h4>
      <p>${esc(c.look)}</p>
      <button class="copy-btn" type="button">Copy caption rule</button>
    `;
    card.querySelector(".copy-btn").addEventListener("click", () => {
      copyText(prompt, `Copied ${c.name} rule`);
    });
    captionsGrid.appendChild(card);
  });
}

function renderGrades() {
  gradesGrid.innerHTML = "";
  GRADES.forEach((g) => {
    const card = document.createElement("article");
    card.className = "mini-card";
    card.innerHTML = `
      <div class="mini-meta">${esc(g.use)}</div>
      <h4>${esc(g.name)}</h4>
      <p><code>${esc(g.ffmpeg)}</code></p>
      <button class="copy-btn" type="button">Copy ffmpeg filter</button>
    `;
    card.querySelector(".copy-btn").addEventListener("click", () => {
      copyText(`-vf "${g.ffmpeg}"`, `Copied ${g.name} filter`);
    });
    gradesGrid.appendChild(card);
  });
}

// Replace with your real Razorpay / Lemon Squeezy / Gumroad payment page URL before taking paid orders.
const PAYMENT_LINK_URL = "";

const DEMOS = [
  {
    name: "60 fps Launch Film",
    meta: "12.0 s · 1920×1080 · 60 fps",
    src: "./media/demo-slab-60fps.mp4",
    poster: "./media/poster-slab.jpg",
    landscape: true,
    desc: "Pure-code S LAB-style promo: kinetic hook, frosted prompt bar, 3-card deck deal, live Portra 400 wipe, obsidian stats.",
    prompt: "Create a 12s 1920x1080 60fps ReelPress launch film: kinetic hook, frosted prompt bar, 3 tilted pipeline cards with real RMS waveform, live Portra 400 vs Flat Log wipe, obsidian stats drop, crisp end hold."
  },
  {
    name: "Cinetic v5 Master",
    meta: "52.5 s · All Skills Fused",
    src: "./media/demo-v5.mp4",
    poster: "./media/poster-v5.jpg",
    desc: "Seam-aperture opener, live 64-bar RMS waveform, 5-band Swiss wipe, Hold-the-Edge crimson wipe, SVG 01→04 flow map.",
    prompt: "Edit raw.mp4 using ReelPress + cinetic v5: DAY 01 seam opener, real RMS waveform bar, per-letter stagger, 5 Swiss moving bands, Hold-the-Edge crimson wipe, SVG 01→04 connector, Portra 400, -14 LUFS."
  },
  {
    name: "Kinetic Doc + Light Table",
    meta: "52.5 s · Portra 400",
    src: "./media/demo-v4.mp4",
    poster: "./media/storyboard.jpg",
    desc: "3-act hybrid master: red name wipe, B&W archival prints, Swiss poster page, backlit 4-up contact sheet, piano BGM.",
    prompt: "Edit raw.mp4 using ReelPress in Kinetic Doc + Swiss Grid + Archive Light Table style with Portra 400 grade, CC0 SFX, -14 LUFS."
  },
  {
    name: "Swiss Grid",
    meta: "14.0 s · Editorial Crisp",
    src: "./media/demo-swiss-grid.mp4",
    poster: "./media/poster-swiss.jpg",
    desc: "6-column modular #EAE9E5 grid, framed talking-head, flush-left white caption strip, red 01–04 chapter index.",
    prompt: "Edit raw.mp4 using ReelPress in Swiss Grid style: 6-column modular white grid, flush-left Inter type, giant #E30613 chapter numerals, Editorial Crisp grade."
  },
  {
    name: "Newspaper Front Page",
    meta: "13.5 s · Warm Matte + B&W",
    src: "./media/demo-newspaper-frontpage.mp4",
    poster: "./media/poster-news.jpg",
    desc: "Cream newsprint masthead, ruled serif headlines, real B&W cutout photo inserts, crimson #9E2A2B rule.",
    prompt: "Edit raw.mp4 using ReelPress in Newspaper Front Page style: cream newsprint columns, Playfair Display headlines, B&W cutout photos, Warm Matte grade."
  },
  {
    name: "Monochrome Essay",
    meta: "12.5 s · Silver Noir",
    src: "./media/demo-monochrome-essay.mp4",
    poster: "./media/poster-noir.jpg",
    desc: "High-contrast B&W cinema grade with fine film grain, centered Playfair Italic whisper subtitles, slow pacing.",
    prompt: "Edit raw.mp4 using ReelPress in Monochrome Essay style: Silver Noir B&W grade, fine grain, centered Playfair Italic serif captions, piano sting."
  }
];

const demosGrid = document.getElementById("demos-grid");
if (demosGrid) {
  DEMOS.forEach((d) => {
    const card = document.createElement("article");
    card.className = "demo-card";
    card.innerHTML = `
      <div class="demo-video-wrap${d.landscape ? " landscape" : ""}">
        <video src="${esc(d.src)}" ${d.poster ? `poster="${esc(d.poster)}"` : ""} controls playsinline preload="metadata"></video>
      </div>
      <div class="demo-body">
        <div class="mini-meta">${esc(d.meta)}</div>
        <h3>${esc(d.name)}</h3>
        <p>${esc(d.desc)}</p>
        <button class="copy-btn" type="button">Copy prompt</button>
      </div>
    `;
    card.querySelector(".copy-btn").addEventListener("click", () => {
      copyText(d.prompt, `Copied ${d.name} prompt`);
    });
    demosGrid.appendChild(card);
  });
}

const copySetupBtn = document.getElementById("copy-setup-btn");
if (copySetupBtn) {
  copySetupBtn.addEventListener("click", () => {
    copyText("git clone https://github.com/umeshchandra0980/reelpress-video-skills.git && cd reelpress-video-skills && bash scripts/setup-external-skills.sh", "Copied install command");
  });
}

// ---- Prompt Customizer (original ReelPress templates) ----
const cStyle = document.getElementById("c-style");
const cCaption = document.getElementById("c-caption");
const cGrade = document.getElementById("c-grade");
const cAspect = document.getElementById("c-aspect");
const cFps = document.getElementById("c-fps");
const cTopic = document.getElementById("c-topic");
const cRef = document.getElementById("c-ref");
const cPreview = document.getElementById("c-preview");
const jStyle = document.getElementById("j-style");
const jLift = document.getElementById("j-lift");
const jFile = document.getElementById("j-file");
const lpWrap = document.getElementById("live-preview-wrap");
const lpVideo = document.getElementById("lp-video");
const lpMeta = document.getElementById("lp-meta");
const lpToggle = document.getElementById("lp-toggle");
const lpGradeName = document.getElementById("lp-grade-name");
const creditsBadge = document.getElementById("credits-badge");

const FREE_BETA_LIMIT = 5;
const MAX_UPLOAD_BYTES = 45 * 1024 * 1024;
let previewGraded = true;
let selectedFileName = "";
let selectedFile = null;
let pollTimer = null;

function populateSelect(el, list, labelFn) {
  if (!el) return;
  el.innerHTML = list.map((item) => `<option value="${esc(item.id)}">${esc(labelFn(item))}</option>`).join("");
}

populateSelect(cStyle, STYLES, (s) => `${s.name} (${s.category})`);
populateSelect(cCaption, CAPTIONS, (c) => `${c.name} — ${c.fonts}`);
populateSelect(cGrade, GRADES, (g) => g.name);
if (cGrade) cGrade.value = "clean-natural";

function getCssPreviewFilter(gradeId, liftPct) {
  const b = 1 + liftPct / 100;
  if (gradeId === "bw-archive" || gradeId === "silver-noir") return `grayscale(1) contrast(1.18) brightness(${b.toFixed(2)})`;
  if (gradeId === "portra-400" || gradeId === "golden-hour") return `brightness(${(b * 1.02).toFixed(2)}) contrast(1.06) saturate(1.08) sepia(0.10)`;
  if (gradeId === "bright-lift") return `brightness(${(b * 1.04).toFixed(2)}) contrast(1.04) saturate(1.02)`;
  if (gradeId === "keylight-warm") return `brightness(${(b * 1.07).toFixed(2)}) contrast(1.05) saturate(1.00) sepia(0.06)`;
  if (gradeId === "muted-neutral") return `brightness(${b.toFixed(2)}) contrast(0.98) saturate(0.84)`;
  if (gradeId === "vision3-500t") return `brightness(${b.toFixed(2)}) contrast(1.10) saturate(1.06)`;
  return `brightness(${b.toFixed(2)}) contrast(1.04) saturate(1.02)`;
}

function getSelectedCustomizer() {
  const s = STYLES.find((x) => x.id === cStyle?.value) || STYLES[0];
  const c = CAPTIONS.find((x) => x.id === cCaption?.value) || CAPTIONS[0];
  const g = GRADES.find((x) => x.id === cGrade?.value) || GRADES[0];
  const lift = Number(jLift?.value || 0);
  return {
    s, c, g, lift,
    aspect: cAspect?.value || "9:16 (1080×1920)",
    fps: cFps?.value || "60 fps",
    topic: (selectedFileName || cTopic?.value || "raw.mp4").trim(),
    ref: (cRef?.value || "").trim(),
  };
}

function applyLivePreviewFilter() {
  if (!lpVideo) return;
  const { g, lift } = getSelectedCustomizer();
  if (lpGradeName) lpGradeName.textContent = g.name;
  lpVideo.style.filter = previewGraded ? getCssPreviewFilter(g.id, lift) : "none";
  if (lpToggle) lpToggle.textContent = previewGraded ? "Preview: GRADED" : "Preview: ORIGINAL";
}

function updateCustomizer() {
  if (!cPreview) return;
  const { s, c, g, aspect, fps, topic, ref, lift } = getSelectedCustomizer();
  const gammaVal = (1 + lift / 90).toFixed(2);
  const brightVal = (lift / 500).toFixed(3);
  const extraLift = lift > 0 ? `,eq=gamma=${gammaVal}:brightness=${brightVal}` : "";
  const refBlock = ref ? `\n- Reference to remake (adapt cleanly to my video): ${ref}` : "";
  const text = `Edit "${topic}" in Antigravity / Claude Code using ReelPress (${aspect}, ${fps}):
- Style: ${s.name} (${s.category}) · Palette ${s.palette.join(", ")} · Fonts ${s.fonts.join(" / ")}
- Captions: ${c.name} (${c.fonts}) — zero grey boxes, zero smiling emojis
- Lighting / Color Grade: ${g.name} (-vf "${g.ffmpeg}${extraLift}") — keep natural skin tone, never washed out${refBlock}
- Pipeline: measure.mjs → local faster-whisper → real CC photos / Lucide SVGs → CC0 SFX → -14 LUFS mastering`;
  cPreview.textContent = text;
  if (jStyle) jStyle.value = `${s.name} · ${g.name}`;
  const jMode = document.getElementById("j-mode");
  const jTitleWrap = document.getElementById("j-title-wrap");
  if (jMode && !jMode.dataset.userLocked) {
    const isMontageStyle = ["hype-tech-spot", "workout-energy", "voless-kinetic-open"].includes(s.id);
    const isCaptionStyle = ["kinetic-doc", "founder-log", "podcast-cut", "swiss-grid", "newspaper-frontpage", "monochrome-essay"].includes(s.id);
    if (isMontageStyle) jMode.value = "montage";
    else if (isCaptionStyle) jMode.value = "captions";
    if (jTitleWrap) jTitleWrap.style.display = jMode.value === "montage" ? "" : "none";
  }
  applyLivePreviewFilter();
}

[cStyle, cCaption, cGrade, cAspect, cFps, cTopic, cRef, jLift].forEach((el) => {
  if (el) el.addEventListener("input", updateCustomizer);
  if (el) el.addEventListener("change", updateCustomizer);
});
jFile?.addEventListener("change", () => {
  const f = jFile.files?.[0];
  if (!f) return;
  selectedFile = f;
  selectedFileName = f.name;
  if (lpVideo) {
    lpVideo.src = URL.createObjectURL(f);
    lpWrap.hidden = false;
    lpMeta.textContent = `${f.name} · ${(f.size / (1024 * 1024)).toFixed(1)} MB (local preview)`;
  }
  updateCustomizer();
  showToast("Loaded local preview");
});
lpToggle?.addEventListener("click", () => {
  previewGraded = !previewGraded;
  applyLivePreviewFilter();
});
document.getElementById("c-copy-prompt")?.addEventListener("click", () => {
  copyText(cPreview.textContent, "Copied brief for Antigravity");
});
document.getElementById("c-copy-ff")?.addEventListener("click", () => {
  const { g, lift } = getSelectedCustomizer();
  const gammaVal = (1 + lift / 90).toFixed(2);
  const brightVal = (lift / 500).toFixed(3);
  copyText(`-vf "${g.ffmpeg}${lift > 0 ? `,eq=gamma=${gammaVal}:brightness=${brightVal}` : ""}"`, `Copied ${g.name} filter`);
});
updateCustomizer();

// ---- Family Beta Queue (No Login, 5 Free Credits) ----
const QUEUE_KEY = "reelpress_family_queue_v2";
const CREDITS_KEY = "reelpress_family_used_v2";
const jobForm = document.getElementById("job-form");
const jobStatus = document.getElementById("j-status");
const queueList = document.getElementById("queue-list");
const qCount = document.getElementById("q-count");

function loadJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
}
function saveJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

function updateCreditsUI() {
  const used = Number(loadJson(CREDITS_KEY, 0));
  const left = Math.max(0, FREE_BETA_LIMIT - used);
  if (creditsBadge) creditsBadge.textContent = `${left} / ${FREE_BETA_LIMIT}`;
  const btn = document.getElementById("j-submit");
  if (btn) btn.textContent = left > 0 ? `Queue Edit (${left} of ${FREE_BETA_LIMIT} Free Credits Left)` : "All 5 Beta Credits Used — Use Antigravity Copy Above";
}

function renderQueue() {
  if (!queueList || !qCount) return;
  const jobs = loadJson(QUEUE_KEY, []);
  qCount.textContent = String(jobs.length);
  updateCreditsUI();
  if (!jobs.length) {
    queueList.innerHTML = `<div class="q-item"><p style="color:var(--muted)">No edits queued yet. Drop a video above (no login!) — preview grades live, upload to queue, and track download status right here.</p></div>`;
    return;
  }
  queueList.innerHTML = "";
  jobs.slice(0, 8).forEach((j) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "q-item q-item-btn";
    btn.innerHTML = `
      <div class="q-top"><span>${esc(j.id)}</span><span>${esc(j.status)}</span></div>
      <div><strong>${esc(j.file_name || j.email)}</strong> · ${esc(j.language)}</div>
      <div style="color:var(--muted);font-size:12px">${esc(j.style_id)} · ${esc(j.caption_id)} · ${esc(j.grade_id)}${j.raw_storage_path ? " · uploaded" : ""}</div>
    `;
    btn.addEventListener("click", () => {
      const inp = document.getElementById("track-id");
      if (inp) inp.value = j.id;
      checkJobStatus(j.id, true);
    });
    queueList.appendChild(btn);
  });
}

function uploadWithProgress(url, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let loadedBytes = 0;
    xhr.open("PUT", url, true);
    xhr.timeout = 180000;
    xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
    xhr.upload.onprogress = (ev) => {
      loadedBytes = ev.loaded || 0;
      if (ev.lengthComputable && onProgress) onProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Upload failed (HTTP ${xhr.status}): ${(xhr.responseText || "").slice(0, 120)}`));
    };
    xhr.ontimeout = () => reject(new Error(`Upload timed out at ${(loadedBytes / (1024 * 1024)).toFixed(1)} MB. Try a smaller/trimmed clip.`));
    xhr.onerror = () => {
      const mb = (loadedBytes / (1024 * 1024)).toFixed(1);
      reject(new Error(`Upload dropped at ${mb}/${(file.size / (1024 * 1024)).toFixed(1)} MB. Wait for any video export to finish (file changed), check connection, and retry.`));
    };
    xhr.send(file);
  });
}

async function checkJobStatus(jobId, startPoll = false) {
  const box = document.getElementById("track-result");
  if (!box) return;
  const id = String(jobId || "").trim();
  if (!id) {
    box.hidden = false;
    box.textContent = "Enter a valid job ID (starts with rp_).";
    return;
  }
  clearTimeout(pollTimer);
  try {
    const resp = await fetch(`/api/job-status?id=${encodeURIComponent(id)}`);
    if (resp.status === 501) {
      box.hidden = false;
      box.innerHTML = `<span class="track-badge">local-only</span> Live tracking turns on after deploying to <strong>Vercel + Supabase</strong>.`;
      return;
    }
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      box.hidden = false;
      box.innerHTML = `<span class="track-badge failed">error</span> ${esc(data.error || "Could not load job.")}`;
      return;
    }
    const j = data.job;
    const badgeCls = j.status === "done" ? "done" : j.status === "failed" ? "failed" : j.status === "rendering" ? "rendering" : "";
    let extra = "";
    if (j.status === "done" && j.download_url) {
      extra = `<div style="margin-top:8px"><a class="btn btn-accent btn-sm" href="${esc(j.download_url)}" target="_blank" rel="noopener">Download Finished MP4 ↓</a></div>`;
    } else if (j.status === "failed" && j.error_message) {
      extra = `<div style="color:#dc2626;margin-top:4px">${esc(j.error_message)}</div>`;
    }
    box.hidden = false;
    box.innerHTML = `<span class="track-badge ${badgeCls}">${esc(j.status)}</span> <strong>${esc(j.id)}</strong><div style="margin-top:4px;color:var(--muted)">${esc(j.progress_note || "Waiting for worker…")}</div>${extra}`;

    // Update cached job badge in local queue list
    const jobs = loadJson(QUEUE_KEY, []);
    const idx = jobs.findIndex((x) => x.id === j.id);
    if (idx >= 0 && jobs[idx].status !== j.status) {
      jobs[idx].status = j.status;
      saveJson(QUEUE_KEY, jobs);
      renderQueue();
    }

    if (startPoll && j.status !== "done" && j.status !== "failed") {
      pollTimer = setTimeout(() => checkJobStatus(id, true), 5000);
    }
  } catch {
    box.hidden = false;
    box.innerHTML = `<span class="track-badge">offline</span> Could not reach <code>/api/job-status</code> (static GitHub Pages mode).`;
  }
}

document.getElementById("j-mode")?.addEventListener("change", (ev) => {
  ev.target.dataset.userLocked = "1";
  const wrap = document.getElementById("j-title-wrap");
  if (wrap) wrap.style.display = ev.target.value === "montage" ? "" : "none";
});

document.getElementById("track-btn")?.addEventListener("click", () => {
  checkJobStatus(document.getElementById("track-id")?.value, true);
});

jobForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const used = Number(loadJson(CREDITS_KEY, 0));
  if (used >= FREE_BETA_LIMIT) {
    jobStatus.className = "job-status err";
    jobStatus.textContent = "All 5 free Family Beta credits used in this browser. Copy the Antigravity brief above to keep editing free on your own computer!";
    return;
  }

  const email = (document.getElementById("j-email").value || "").trim().toLowerCase();
  const footageUrl = (document.getElementById("j-url").value || "").trim();
  const language = document.getElementById("j-lang").value;
  const rawNotes = (document.getElementById("j-notes").value || "").trim();
  const editMode = document.getElementById("j-mode")?.value || "montage";
  const slamTitle = (document.getElementById("j-title")?.value || "").trim().replace(/[\[\]]/g, "");
  const directives = [`[MODE:${editMode}]`, ...(editMode === "montage" && slamTitle ? [`[TITLE:${slamTitle}]`] : [])].join(" ");
  const notes = `${directives} ${rawNotes}`.trim().slice(0, 500);
  const wantsUpload = Boolean(document.getElementById("j-upload-toggle")?.checked && selectedFile);
  const { s, c, g, ref, lift, aspect, fps } = getSelectedCustomizer();

  const submitBtn = document.getElementById("j-submit");
  const progWrap = document.getElementById("upload-progress-wrap");
  const progFill = document.getElementById("upload-progress-fill");
  const progLabel = document.getElementById("upload-progress-label");

  let rawStoragePath = "";
  let reservedJobId = "";
  let uploadNotice = "";

  if (wantsUpload) {
    if (selectedFile.size > MAX_UPLOAD_BYTES) {
      jobStatus.className = "job-status err";
      jobStatus.textContent = `File is ${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB (max 45 MB). Trim the clip or paste a Drive link.`;
      return;
    }
    try {
      if (submitBtn) submitBtn.disabled = true;
      jobStatus.className = "job-status";
      jobStatus.textContent = "Preparing secure upload…";
      const signResp = await fetch("/api/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: selectedFile.name, sizeBytes: selectedFile.size }),
      });
      if (signResp.ok) {
        const signData = await signResp.json();
        reservedJobId = signData.jobId;
        if (progWrap) progWrap.hidden = false;
        await uploadWithProgress(signData.uploadUrl, selectedFile, (pct) => {
          if (progFill) progFill.style.width = `${pct}%`;
          if (progLabel) progLabel.textContent = `Uploading raw clip… ${pct}%`;
        });
        rawStoragePath = signData.objectPath;
        if (progLabel) progLabel.textContent = "Upload complete ✓";
      } else if (signResp.status === 501) {
        uploadNotice = " (Cloud upload not configured on this host — saved local ticket only.)";
      } else {
        const errData = await signResp.json().catch(() => ({}));
        throw new Error(errData.error || "Could not start upload.");
      }
    } catch (err) {
      if (progWrap) progWrap.hidden = true;
      if (submitBtn) submitBtn.disabled = false;
      jobStatus.className = "job-status err";
      jobStatus.textContent = String(err?.message || "Upload failed.");
      return;
    }
  }

  const payload = {
    jobId: reservedJobId || undefined,
    email,
    fileName: selectedFileName || "",
    rawStoragePath,
    footageUrl,
    styleId: s.id,
    captionId: c.id,
    gradeId: g.id,
    liftPct: lift,
    aspect,
    fps,
    referencePrompt: ref,
    language,
    tier: "free-preview",
    notes,
  };
  let ticket = null;
  let viaApi = false;

  try {
    const resp = await fetch("/api/request-job", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (resp.status === 409) {
      const data = await resp.json();
      if (submitBtn) submitBtn.disabled = false;
      jobStatus.className = "job-status err";
      jobStatus.textContent = data.error || "Free beta limit reached.";
      return;
    }
    if (resp.ok) {
      const data = await resp.json();
      ticket = data.job;
      viaApi = Boolean(data.persisted);
    }
  } catch {
    // Static GitHub Pages fallback
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }

  if (!ticket) {
    ticket = {
      id: reservedJobId || `rp_${Date.now().toString(36)}`,
      email: email || "family-guest@local",
      file_name: selectedFileName || null,
      raw_storage_path: rawStoragePath || null,
      footage_url: footageUrl || null,
      style_id: s.id,
      caption_id: c.id,
      grade_id: g.id,
      lift_pct: lift,
      aspect,
      fps,
      reference_prompt: ref || null,
      language,
      tier: "free-preview",
      status: "queued-family-beta",
      notes: notes || null,
      created_at: new Date().toISOString(),
    };
  }

  const jobs = loadJson(QUEUE_KEY, []);
  jobs.unshift(ticket);
  saveJson(QUEUE_KEY, jobs);
  saveJson(CREDITS_KEY, used + 1);
  renderQueue();

  const trackInp = document.getElementById("track-id");
  if (trackInp) trackInp.value = ticket.id;

  jobStatus.className = "job-status ok";
  jobStatus.textContent = viaApi
    ? `Queued ${ticket.id}${rawStoragePath ? " with uploaded video" : ""}! Watch live status & download link in the panel → (${FREE_BETA_LIMIT - used - 1} credits left.)`
    : `Ticket ${ticket.id} saved locally${uploadNotice || " — deploy on Vercel + Supabase + run scripts/worker.mjs to enable real upload & auto-return MP4."}`;
  showToast(viaApi ? "Uploaded & queued!" : "Saved local beta ticket");
  if (viaApi) checkJobStatus(ticket.id, true);
});

document.getElementById("q-export")?.addEventListener("click", () => {
  const jobs = loadJson(QUEUE_KEY, []);
  const blob = new Blob([JSON.stringify(jobs, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "reelpress-render-queue.json";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("Exported queue JSON");
});

// ---- Fan Edit Mode (blixvip/easyedit MIT + HyperFrames) ----
const FAN_WORKFLOWS = [
  { id: "speech-beat", name: "Speech + Beat-Cut Montage", meta: "easyedit core · 1080p60", desc: "Best speech with word-by-word animated captions → fast beat-cut montage → B&W hero title shot.", defaultGrade: "Silver Noir", defaultBpm: 128 },
  { id: "velocity", name: "Velocity / Impact Edit", meta: "Beat-locked · Punch", desc: "Speed-ramped hits, crisp riser → boom drops, restrained camera impacts (<=3 per clip), high-contrast look.", defaultGrade: "Punch Contrast", defaultBpm: 140 },
  { id: "sports", name: "Sports / Cricket Tribute", meta: "Athletic Pulse · 9:16", desc: "Highlight cuts locked to drum transients, bold white Oswald stat hits, crowd/whoosh SFX.", defaultGrade: "Punch Contrast", defaultBpm: 132 },
  { id: "cinema-trailer", name: "Anime / Cinema Trailer Cut", meta: "Letterbox · Vision3", desc: "Slow tension build with dialogue quote, hard silence cut, beat-synced climax + B&W end card.", defaultGrade: "Vision3 500T Inspired", defaultBpm: 112 }
];

const fanModeBtn = document.getElementById("fan-mode-btn");
const fanActivateBtn = document.getElementById("fan-activate-btn");
const fanWfGrid = document.getElementById("fan-workflows");
const feTitle = document.getElementById("fe-title");
const feWf = document.getElementById("fe-wf");
const feBpm = document.getElementById("fe-bpm");
const feAspect = document.getElementById("fe-aspect");
const feGrade = document.getElementById("fe-grade");
const fePreview = document.getElementById("fe-preview");

function setFanMode(on, shouldScroll = false) {
  document.body.classList.toggle("fan-mode-active", on);
  if (fanModeBtn) {
    fanModeBtn.setAttribute("aria-pressed", String(on));
    fanModeBtn.textContent = on ? "Fan Edits: ON" : "Fan Edits: OFF";
  }
  if (fanActivateBtn) {
    fanActivateBtn.textContent = on ? "Fan Edit Mode Active (Exit)" : "Activate Fan Edit Mode";
  }
  if (on && shouldScroll) {
    document.getElementById("fan-edits")?.scrollIntoView({ behavior: "smooth" });
  }
  showToast(on ? "Fan Edit Mode ON" : "Editorial Mode ON");
}

fanModeBtn?.addEventListener("click", () => setFanMode(!document.body.classList.contains("fan-mode-active"), true));
fanActivateBtn?.addEventListener("click", () => setFanMode(!document.body.classList.contains("fan-mode-active"), false));

function renderFanWorkflows() {
  if (!fanWfGrid) return;
  const activeId = feWf?.value || "speech-beat";
  fanWfGrid.innerHTML = "";
  FAN_WORKFLOWS.forEach((w) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "fan-wf-card" + (w.id === activeId ? " active" : "");
    card.style.textAlign = "left";
    card.style.color = "inherit";
    card.innerHTML = `<div class="mini-meta">${esc(w.meta)}</div><h4>${esc(w.name)}</h4><p>${esc(w.desc)}</p>`;
    card.addEventListener("click", () => {
      if (feWf) feWf.value = w.id;
      if (feBpm) feBpm.value = String(w.defaultBpm);
      if (feGrade) feGrade.value = w.defaultGrade;
      renderFanWorkflows();
      updateFanPreview();
      if (!document.body.classList.contains("fan-mode-active")) setFanMode(true, false);
    });
    fanWfGrid.appendChild(card);
  });
}

function updateFanPreview() {
  if (!fePreview) return;
  const title = (feTitle?.value || "My Clip").trim();
  const wf = FAN_WORKFLOWS.find((w) => w.id === feWf?.value) || FAN_WORKFLOWS[0];
  const bpm = Number(feBpm?.value || 128);
  const aspect = feAspect?.value || "16:9 (1920×1080)";
  const grade = feGrade?.value || "Punch Contrast";
  const safeTitle = title.replace(/"/g, "'");
  fePreview.textContent = `# Option A — Local easyedit (MIT, HyperFrames 1080p60)
python -m easyedit.doctor
python -m easyedit "${safeTitle}" --no-render
python -m easyedit.sheet "${safeTitle}"   # review qa/report.txt
python -m easyedit "${safeTitle}"

# Option B — Antigravity / ReelPress Fan Edit Brief
Workflow: ${wf.name} (${aspect}, 60 fps, ${bpm} BPM)
Grade: ${grade} · SFX: CC0 riser -> boom -> whoosh · Audio: -14 LUFS
Rule: Use ONLY footage & music you own or have rights to.`;
}

[feTitle, feWf, feBpm, feAspect, feGrade].forEach((el) => {
  if (el) el.addEventListener("input", () => { renderFanWorkflows(); updateFanPreview(); });
  if (el) el.addEventListener("change", () => { renderFanWorkflows(); updateFanPreview(); });
});

document.getElementById("fe-copy-cmd")?.addEventListener("click", () => {
  copyText(fePreview.textContent, "Copied Fan Edit brief & commands");
});
document.getElementById("fe-send-queue")?.addEventListener("click", () => {
  const title = (feTitle?.value || "Fan Edit Clip").trim();
  const wf = FAN_WORKFLOWS.find((w) => w.id === feWf?.value) || FAN_WORKFLOWS[0];
  const jMode = document.getElementById("j-mode");
  const jTitle = document.getElementById("j-title");
  const jTitleWrap = document.getElementById("j-title-wrap");
  if (jMode) jMode.value = "montage";
  if (jTitle) jTitle.value = title.slice(0, 20).toUpperCase();
  if (jTitleWrap) jTitleWrap.style.display = "";
  const notes = document.getElementById("j-notes");
  if (notes) notes.value = `[FAN EDIT · ${wf.name}] ${title} · ${feBpm?.value || 128} BPM · ${feGrade?.value || "Punch Contrast"}`;
  if (cRef) cRef.value = `easyedit workflow: ${wf.name} (${title}, ${feBpm?.value || 128} BPM)`;
  updateCustomizer();
  document.getElementById("request")?.scrollIntoView({ behavior: "smooth" });
  showToast("Synced Fan Edit mode + title to queue");
});

renderFanWorkflows();
updateFanPreview();

renderQueue();

searchInput.addEventListener("input", renderStyles);
renderTabs();
renderStyles();
renderCaptions();
renderGrades();
