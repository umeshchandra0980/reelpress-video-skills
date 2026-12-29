/**
 * Vercel Serverless Function — POST /api/request-job
 * Family Beta Mode: No mandatory login, 5 free preview credits per browser/session
 * (change FREE_PREVIEW_LIMIT back to 1 before public paid launch!).
 */
const FREE_PREVIEW_LIMIT = 5;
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

  const rawEmail = String(body?.email || '').trim().toLowerCase();
  const email = rawEmail && EMAIL_RE.test(rawEmail) ? rawEmail : 'family-guest@local';
  const footageUrl = String(body?.footageUrl || '').trim();
  const fileName = String(body?.fileName || '').trim().slice(0, 140);
  const styleId = String(body?.styleId || 'swiss-grid').trim().slice(0, 64);
  const captionId = String(body?.captionId || 'cap-chest-clean').trim().slice(0, 64);
  const gradeId = String(body?.gradeId || 'bright-lift').trim().slice(0, 64);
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

  const job = {
    id: `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    email,
    file_name: fileName || null,
    footage_url: footageUrl || null,
    style_id: styleId,
    caption_id: captionId,
    grade_id: gradeId,
    reference_prompt: referencePrompt || null,
    language,
    tier,
    status: tier === 'free-preview' ? 'queued-family-beta' : 'awaiting-payment',
    notes: notes || null,
    created_at: new Date().toISOString(),
  };

  const supaUrl = process.env.SUPABASE_URL;
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supaUrl && supaKey) {
    try {
      if (tier === 'free-preview' && email !== 'family-guest@local') {
        const chk = await fetch(
          `${supaUrl}/rest/v1/render_jobs?email=eq.${encodeURIComponent(email)}&tier=eq.free-preview&select=id`,
          { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } }
        );
        if (chk.ok) {
          const existing = await chk.json();
          if (Array.isArray(existing) && existing.length >= FREE_PREVIEW_LIMIT) {
            return res.status(409).json({
              ok: false,
              code: 'FREE_LIMIT_REACHED',
              error: `All ${FREE_PREVIEW_LIMIT} free beta previews have been used for ${email}.`,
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
        return res.status(502).json({ ok: false, error: 'Database insert failed. Check SUPABASE_URL schema.' });
      }
      return res.status(201).json({ ok: true, persisted: true, limit: FREE_PREVIEW_LIMIT, job });
    } catch {
      return res.status(502).json({ ok: false, error: 'Could not reach Supabase.' });
    }
  }

  return res.status(201).json({
    ok: true,
    persisted: false,
    limit: FREE_PREVIEW_LIMIT,
    note: 'Family Beta mode active. Connect Supabase on Vercel for shared multi-device queue storage.',
    job,
  });
}
