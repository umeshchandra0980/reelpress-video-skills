/**
 * Vercel Serverless Function — POST /api/request-job
 * Option 1 ("Wizard of Oz" MVP): Accepts 1 free watermarked 720p preview request
 * and enforces 1-per-email rate limit when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set.
 * Falls back cleanly to returning a structured queue ticket for manual local rendering on D:\.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const email = String(body?.email || '').trim().toLowerCase();
  const footageUrl = String(body?.footageUrl || '').trim();
  const styleId = String(body?.styleId || 'swiss-grid').trim().slice(0, 64);
  const captionId = String(body?.captionId || 'cap-chest-clean').trim().slice(0, 64);
  const gradeId = String(body?.gradeId || 'portra-400').trim().slice(0, 64);
  const language = String(body?.language || 'English').trim().slice(0, 40);
  const tier = body?.tier === 'paid' ? 'paid' : 'free-preview';
  const notes = String(body?.notes || '').trim().slice(0, 500);

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
  }
  if (footageUrl && !/^https?:\/\//i.test(footageUrl)) {
    return res.status(400).json({ ok: false, error: 'Footage link must start with http:// or https://' });
  }

  const job = {
    id: `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    email,
    footage_url: footageUrl || null,
    style_id: styleId,
    caption_id: captionId,
    grade_id: gradeId,
    language,
    tier,
    status: tier === 'free-preview' ? 'queued-free-watermarked' : 'awaiting-payment',
    notes: notes || null,
    created_at: new Date().toISOString(),
  };

  // Optional Supabase persistence (zero-bloat REST call — no SDK needed!)
  const supaUrl = process.env.SUPABASE_URL;
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supaUrl && supaKey) {
    try {
      if (tier === 'free-preview') {
        const chk = await fetch(
          `${supaUrl}/rest/v1/render_jobs?email=eq.${encodeURIComponent(email)}&tier=eq.free-preview&select=id&limit=1`,
          { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } }
        );
        if (chk.ok) {
          const existing = await chk.json();
          if (Array.isArray(existing) && existing.length > 0) {
            return res.status(409).json({
              ok: false,
              code: 'FREE_PREVIEW_USED',
              error: 'Your 1 free watermarked preview has already been used for this email. Unlock a full 1080p render to continue.',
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
        return res.status(502).json({ ok: false, error: 'Database insert failed. Check SUPABASE_URL table schema.' });
      }
      return res.status(201).json({ ok: true, persisted: true, job });
    } catch {
      return res.status(502).json({ ok: false, error: 'Could not reach Supabase.' });
    }
  }

  return res.status(201).json({
    ok: true,
    persisted: false,
    note: 'Connect SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on Vercel for shared persistence & strict 1-per-email enforcement.',
    job,
  });
}
