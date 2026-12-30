/**
 * Vercel Serverless Function — GET /api/job-status?id=rp_...
 * Returns non-sensitive job progress and, once done, a fresh 24-hour signed download URL.
 */
const JOB_ID_RE = /^rp_[a-z0-9_]{4,24}$/;
const OUTPUT_BUCKET = process.env.OUTPUT_BUCKET || 'rendered-outputs';
const SIGNED_TTL_SEC = 24 * 60 * 60;

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const id = String(req.query?.id || '').trim();
  if (!JOB_ID_RE.test(id)) {
    return res.status(400).json({ ok: false, error: 'Invalid job ID.' });
  }

  const supaUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const edgeBase = process.env.SUPABASE_EDGE_API_URL || (supaUrl ? `${supaUrl}/functions/v1/reelpress-api` : '');
  if (!supaUrl) {
    return res.status(501).json({
      ok: false,
      code: 'CLOUD_NOT_CONFIGURED',
      error: 'Status tracking requires Vercel + Supabase env vars.',
    });
  }
  if (!supaKey && edgeBase) {
    try {
      const fwd = await fetch(`${edgeBase}/job-status?id=${encodeURIComponent(id)}`);
      const data = await fwd.json().catch(() => ({ ok: false, error: 'Upstream error.' }));
      return res.status(fwd.status).json(data);
    } catch {
      return res.status(502).json({ ok: false, error: 'Could not reach status service.' });
    }
  }

  try {
    const resp = await fetch(
      `${supaUrl}/rest/v1/render_jobs?id=eq.${encodeURIComponent(id)}&select=id,file_name,style_id,caption_id,grade_id,aspect,fps,status,progress_note,error_message,output_storage_path,output_url,created_at,updated_at`,
      { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } }
    );
    if (!resp.ok) {
      return res.status(502).json({ ok: false, error: 'Could not query job status.' });
    }
    const rows = await resp.json();
    if (!Array.isArray(rows) || !rows.length) {
      return res.status(404).json({ ok: false, error: `Job ${id} not found.` });
    }

    const row = rows[0];
    let downloadUrl = row.output_url || null;

    if (row.status === 'done' && row.output_storage_path && !downloadUrl) {
      const signResp = await fetch(
        `${supaUrl}/storage/v1/object/sign/${encodeURIComponent(OUTPUT_BUCKET)}/${row.output_storage_path}`,
        {
          method: 'POST',
          headers: {
            apikey: supaKey,
            Authorization: `Bearer ${supaKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ expiresIn: SIGNED_TTL_SEC }),
        }
      );
      if (signResp.ok) {
        const signData = await signResp.json();
        const rel = String(signData?.signedURL || signData?.signedUrl || '');
        if (rel) {
          downloadUrl = rel.startsWith('http')
            ? rel
            : `${supaUrl}/storage/v1${rel.startsWith('/') ? '' : '/'}${rel}`;
        }
      }
    }

    return res.status(200).json({
      ok: true,
      job: {
        id: row.id,
        file_name: row.file_name,
        style_id: row.style_id,
        caption_id: row.caption_id,
        grade_id: row.grade_id,
        aspect: row.aspect,
        fps: row.fps,
        status: row.status,
        progress_note: row.progress_note,
        error_message: row.error_message,
        download_url: downloadUrl,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
    });
  } catch {
    return res.status(502).json({ ok: false, error: 'Failed to reach Supabase.' });
  }
}
