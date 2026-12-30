# ReelPress Path B Worker — 24/7 Docker Image (Cloud Run / Railway / Fly.io / Hetzner VPS)
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      ffmpeg python3 python3-pip fonts-dejavu-core fonts-liberation ca-certificates \
    && pip3 install --no-cache-dir --break-system-packages pillow faster-whisper \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json ./
COPY scripts ./scripts
COPY styles ./styles
COPY skills ./skills
COPY sfx ./sfx

ENV NODE_ENV=production \
    WORKER_TMP_DIR=/tmp/reelpress-worker \
    HF_HOME=/tmp/hf-cache \
    WHISPER_MODEL=tiny \
    POLL_MS=8000

CMD ["node", "scripts/worker.mjs"]
