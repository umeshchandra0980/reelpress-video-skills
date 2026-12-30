/**
 * Vercel Serverless Function — POST /api/request-job
 * Path A: Family Beta Mode (default FREE_PREVIEW_LIMIT=5; set to 1 in Vercel env before public launch).
 * Accepts either a directly uploaded Supabase Storage path (rawStoragePath) or an optional footageUrl.
 */
const DEFAULT_LIMIT = Math.max(1, Number(process.env.FREE_PREVIEW_LIMIT || 5));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const JOB_ID_RE = /^rp_[a-z0-9]{4,14}_[a-z0-9]{3,8}$/;
const STORAGE_PATH_RE = /^jobs\/rp_[a-z0-9_]+\/[a-z0-9._-]{1,64}$/i;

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

  const rawEmail = String(body?.email || '').trim().toLowerCase();
  const email = rawEmail && EMAIL_RE.test(rawEmail) ? rawEmail : 'family-guest@local';
  const footageUrl = String(body?.footageUrl || '').trim();
  const rawStoragePath = String(body?.rawStoragePath || '').trim();
  const fileName = String(body?.fileName || '').trim().slice(0, 140);
  const styleId = String(body?.styleId || 'swiss-grid').trim().slice(0, 64);
  const captionId = String(body?.captionId || 'cap-chest-clean').trim().slice(0, 64);
  const gradeId = String(body?.gradeId || 'clean-natural').trim().slice(0, 64);
  const liftPct = Math.max(0, Math.min(40, Math.round(Number(body?.liftPct ?? 0) || 0)));
  const aspect = String(body?.aspect || '9:16 (1080×1920)').trim().slice(0, 40);
  const fps = String(body?.fps || '30 fps').trim().slice(0, 20);
  const referencePrompt = String(body?.referencePrompt || '').trim().slice(0, 800);
  const language = String(body?.language || 'English').trim().slice(0, 40);
  const tier = body?.tier === 'paid' ? 'paid' : 'free-preview';
  const notes = String(body?.notes || '').trim().slice(0, 500);

  if (rawEmail && !EMAIL_RE.test(rawEmail)) {
    return res.status(400).json({ ok: false, error: 'Email looks invalid (or leave it blank for Family Beta).' });
  }
  if (footageUrl && !/^https?:\/\//i.test(footageUrl)) {
    return res.status(400).json({ ok: false, error: 'Footage link must start with http:// or https://' });
  }
  if (rawStoragePath && (rawStoragePath.includes('..') || !STORAGE_PATH_RE.test(rawStoragePath))) {
    return res.status(400).json({ ok: false, error: 'Invalid uploaded file path.' });
  }

  const candidateId = String(body?.jobId || '').trim();
  const id = JOB_ID_RE.test(candidateId)
    ? candidateId
    : `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const job = {
    id,
    email,
    file_name: fileName || null,
    raw_storage_path: rawStoragePath || null,
    footage_url: footageUrl || null,
    style_id: styleId,
    caption_id: captionId,
    grade_id: gradeId,
    lift_pct: liftPct,
    aspect,
    fps,
    reference_prompt: referencePrompt || null,
    language,
    tier,
    status: tier === 'free-preview' ? 'queued-family-beta' : 'awaiting-payment',
    progress_note: rawStoragePath ? 'Raw clip uploaded — waiting for worker' : 'Queued — waiting for operator',
    notes: notes || null,
    created_at: new Date().toISOString(),
  };

  const supaUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const edgeBase = process.env.SUPABASE_EDGE_API_URL || (supaUrl ? `${supaUrl}/functions/v1/reelpress-api` : '');
  if (supaUrl && !supaKey && edgeBase) {
    try {
      const fwd = await fetch(`${edgeBase}/request-job`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
      });
      const data = await fwd.json().catch(() => ({ ok: false, error: 'Upstream error.' }));
      return res.status(fwd.status).json(data);
    } catch {
      return res.status(502).json({ ok: false, error: 'Could not reach queue service.' });
    }
  }
  if (supaUrl && supaKey) {
    try {
      if (tier === 'free-preview' && email !== 'family-guest@local') {
        const chk = await fetch(
          `${supaUrl}/rest/v1/render_jobs?email=eq.${encodeURIComponent(email)}&tier=eq.free-preview&select=id`,
          { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } }
        );
        if (chk.ok) {
          const existing = await chk.json();
          if (Array.isArray(existing) && existing.length >= DEFAULT_LIMIT) {
            return res.status(409).json({
              ok: false,
              code: 'FREE_LIMIT_REACHED',
              error: `All ${DEFAULT_LIMIT} free beta previews have been used for ${email}.`,
            });
          }
        }
      }

      const ins = await fetch(`${supaUrl}/rest/v1/render_jobs`, {
        method: 'POST',
        headers: {
          apikey: supaKey,
          Authorization: `Bearer ${supaKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify(job),
      });
      if (!ins.ok) {
        return res.status(502).json({ ok: false, error: 'Database insert failed. Check supabase/schema.sql.' });
      }
      return res.status(201).json({ ok: true, persisted: true, limit: DEFAULT_LIMIT, job });
    } catch {
      return res.status(502).json({ ok: false, error: 'Could not reach Supabase.' });
    }
  }

  return res.status(201).json({
    ok: true,
    persisted: false,
    limit: DEFAULT_LIMIT,
    note: 'Family Beta mode active. Connect Supabase on Vercel for shared upload + queue storage.',
    job,
  });
}
