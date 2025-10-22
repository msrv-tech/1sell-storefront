import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  res.setHeader('Cache-Control', 'no-store');
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const upstreamUrl = base.replace(/\/$/, '') + '/cart/promo';
  const body = req.body ?? {};

  if (!base) {
    return res.status(503).json({ error: 'CORE_API_BASE_URL not configured' });
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await upstream.text();
    const status = upstream.status;
    try { return res.status(status).json(JSON.parse(text)); } catch { return res.status(status).send(text); }
  } catch (e) {
    return res.status(502).json({ error: 'upstream_failed' });
  }
}


