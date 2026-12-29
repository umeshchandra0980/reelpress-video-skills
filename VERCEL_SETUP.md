# Deploy ReelPress Option 1 on Vercel (5 Minutes, \$0/mo)

Option 1 keeps your server bill at **\$0/mo**:
- **Vercel** serves the site (`docs/`) + `/api/request-job` serverless endpoint.
- **Supabase (Free tier)** stores signup/request emails and enforces **1 free watermarked 720p preview per email**.
- **You render** queued jobs locally on your own computer (`D:\`) until you reach 10+ paying users.
- **Razorpay / Lemon Squeezy / Gumroad** handles paid unlocks (`₹299 / $5` single full `1080p` reel, `₹999 / $19` 5-reel pack).

## 1. Import on Vercel
1. Go to https://vercel.com/new and import `umeshchandra0980/reelpress-video-skills`.
2. Leave defaults (`vercel.json` sets `"outputDirectory": "docs"` automatically).
3. Click **Deploy**.

## 2. Enable Real 1-Free-Preview Enforcement (Supabase Free Tier)
Run this SQL in Supabase SQL Editor:
```sql
create table if not exists public.render_jobs (
  id text primary key,
  email text not null,
  footage_url text,
  style_id text not null,
  caption_id text not null,
  grade_id text not null,
  language text default 'English',
  tier text not null check (tier in ('free-preview', 'paid')),
  status text not null,
  notes text,
  created_at timestamptz default now()
);
create unique index if not exists one_free_preview_per_email
  on public.render_jobs (email)
  where tier = 'free-preview';
```
Then add two environment variables in **Vercel → Project Settings → Environment Variables**:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## 3. Add Your Payment Link
Replace `PAYMENT_LINK_URL` at the top of `docs/app.js` with your real Razorpay Payment Page, Lemon Squeezy, or Gumroad checkout link before sharing publicly.

## Why NOT render MP4s inside Vercel Serverless?
Vercel limits bundle size (~250 MB) and execution time (10–60s). Headless Chrome + FFmpeg + `faster-whisper` require **minutes of CPU** and >1 GB of binaries. Only move rendering to a cheap worker VPS (Hetzner/Railway/Cloud Run, ~\$6–\$15/mo) **after** real customers pay for the first 10 videos.
