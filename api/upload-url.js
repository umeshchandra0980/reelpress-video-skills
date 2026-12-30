/**
 * Vercel Serverless Function — POST /api/upload-url
 * Creates a short-lived signed upload URL for Supabase Storage bucket "raw-uploads"
 * so the browser uploads raw MP4/MOV/WebM directly to storage (bypasses Vercel 4.5 MB body limit).
 */
const ALLOWED_EXT = new Set(['.mp4', '.mov', '.webm', '.mkv', '.m4v']);
const RAW_BUCKET = process.env.RAW_BUCKET || 'raw-uploads';
const MAX_UPLOAD_MB = Math.max(5, Math.min(500, Number(process.env.MAX_UPLOAD_MB || 45)));

function sanitizeFileName(name) {
  const base = String(name || 'clip.mp4').trim().split(/[/\\]/).pop() || 'clip.mp4';
  const dot = base.lastIndexOf('.');
  const rawExt = dot >= 0 ? base.slice(dot).toLowerCase() : '.mp4';
  const ext = ALLOWED_EXT.has(rawExt) ? rawExt : null;
  if (!ext) return null;
  const stem = base
    .slice(0, dot >= 0 ? dot : base.length)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'clip';
  return `${stem}${ext}`;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const supaUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const edgeBase = process.env.SUPABASE_EDGE_API_URL || (supaUrl ? `${supaUrl}/functions/v1/reelpress-api` : '');
  if (!supaUrl) {
    return res.status(501).json({
      ok: false,
      code: 'CLOUD_NOT_CONFIGURED',
      error: 'Direct upload storage is not configured on this host yet.',
    });
  }
  if (!supaKey && edgeBase) {
    try {
      const fwd = await fetch(`${edgeBase}/upload-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      });
      const data = await fwd.json().catch(() => ({ ok: false, error: 'Upstream error.' }));
      return res.status(fwd.status).json(data);
    } catch {
      return res.status(502).json({ ok: false, error: 'Could not reach upload service.' });
    }
  }

  const safeName = sanitizeFileName(body?.fileName);
  if (!safeName) {
    return res.status(400).json({
      ok: false,
      error: 'Unsupported video type. Use .mp4, .mov, .webm, .mkv, or .m4v.',
    });
  }

  const sizeBytes = Number(body?.sizeBytes || 0);
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return res.status(400).json({ ok: false, error: 'Missing valid file size.' });
  }
  if (sizeBytes > MAX_UPLOAD_MB * 1024 * 1024) {
    return res.status(413).json({
      ok: false,
      error: `File exceeds ${MAX_UPLOAD_MB} MB upload limit. Trim the clip or paste a Drive link.`,
    });
  }

  const jobId = `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const objectPath = `jobs/${jobId}/${safeName}`;

  try {
    const signResp = await fetch(
      `${supaUrl}/storage/v1/object/upload/sign/${encodeURIComponent(RAW_BUCKET)}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          apikey: supaKey,
          Authorization: `Bearer ${supaKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ upsert: false }),
      }
    );
    if (!signResp.ok) {
      return res.status(502).json({
        ok: false,
        error: 'Could not create signed upload URL. Ensure bucket "raw-uploads" exists.',
      });
    }
    const data = await signResp.json();
    // Supabase returns { url: "/object/upload/sign/raw-uploads/...?token=..." }
    const rawSigned = String(data?.url || '');
    const uploadUrl = rawSigned.startsWith('http')
      ? rawSigned
      : `${supaUrl}/storage/v1${rawSigned.startsWith('/') ? '' : '/'}${rawSigned}`;

    return res.status(200).json({
      ok: true,
      jobId,
      bucket: RAW_BUCKET,
      objectPath,
      uploadUrl,
      token: data?.token || null,
      maxUploadMb: MAX_UPLOAD_MB,
    });
  } catch {
    return res.status(502).json({ ok: false, error: 'Failed to reach Supabase Storage.' });
  }
}
