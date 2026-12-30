# Deploy ReelPress Path A on Vercel + Supabase (\$0/mo)

Path A gives you a **real working end-to-end flow** (raw video upload → queued job → your PC renders on `D:\` → finished MP4 downloadable from the website) for **\$0/mo**:
- **Vercel** serves `docs/` + 3 serverless endpoints:
  - `POST /api/upload-url` — mints a short-lived signed upload URL (bypasses Vercel's 4.5 MB body limit)
  - `POST /api/request-job` — validates & queues the job in Postgres (quota via `FREE_PREVIEW_LIMIT`, default `5`)
  - `GET /api/job-status?id=rp_...` — returns live status + a fresh 24-hour signed download URL when `done`
- **Supabase (Free tier)** stores `render_jobs` + 2 **private** Storage buckets (`raw-uploads`, `rendered-outputs`).
- **Your PC (`scripts/worker.mjs`)** polls the queue, grades/crops/normalizes audio (`-14 LUFS`) with FFmpeg on `D:\`, uploads the finished MP4 back, and marks the job `done`.

## 1. Setup Supabase (2 minutes)
1. Create a free project at https://supabase.com
2. Open **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql) — this creates/upgrades `public.render_jobs`, enables RLS, and creates the two **private** buckets (`raw-uploads`, `rendered-outputs`).
3. Grab **Project URL** and **`service_role` key** from **Settings → API**. (Never put `service_role` in browser code!)

## 2. Deploy to Vercel (2 minutes)
1. Go to https://vercel.com/new and import `umeshchandra0980/reelpress-video-skills`.
2. Leave defaults (`vercel.json` sets `"outputDirectory": "docs"` automatically).
3. Add Environment Variables in **Vercel → Project Settings → Environment Variables**:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - Optional: `FREE_PREVIEW_LIMIT` (`5` for Family Beta, change to `1` before public launch)
   - Optional: `MAX_UPLOAD_MB` (default `45`, matches Supabase Free 50 MB object limit)
4. Click **Deploy**.

## 3. Run the Local Render Worker on Your PC (`D:\`)
In PowerShell:
```powershell
$env:SUPABASE_URL = "https://YOUR-PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "YOUR_SERVICE_ROLE_KEY"
$env:WORKER_TMP_DIR = "D:\reelpress-worker-tmp"
node D:\reelpress-repo\scripts\worker.mjs
```
Optional flags/env vars:
- `--once` — process 1 queued job and exit
- `FREE_PREVIEW_720P=1` — render lighter `720p` previews
- `RENDER_CMD="..."` — plug in your own HyperFrames / Whisper pipeline (receives `RP_INPUT`, `RP_OUTPUT`, `RP_JOB_JSON`)
- Test locally without Supabase:
  ```powershell
  node D:\reelpress-repo\scripts\worker.mjs --dry-run --input in.mp4 --out out.mp4 --grade bright-lift --lift 18 --aspect 9:16 --fps 30
  ```

## 4. Upgrading to Path B Later (Fully Automatic 24/7 Docker Worker)
This repo includes a ready-to-build [`Dockerfile`](./Dockerfile) (Node 22 + FFmpeg + Python 3 + Pillow + `faster-whisper` + Linux fonts) that runs the exact same `scripts/worker.mjs` router (`montage` → `auto-plan.mjs` + `hero-montage.mjs`, `captions` → `auto-edit.mjs --captions`, `grade` → safe FFmpeg grade + `-14 LUFS`):
```bash
docker build -t reelpress-worker .
docker run -e SUPABASE_URL=https://ugemafehjnrhgnduaxpu.supabase.co -e WORKER_TOKEN=YOUR_TOKEN reelpress-worker
```
Deploy that image to **Railway**, **Fly.io**, **Cloud Run**, or a **Hetzner VPS** (~\$6–\$15/mo) so your PC can turn off. Swap Storage to **Cloudflare R2** once egress grows.
