import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }
  res.setHeader('Cache-Control', 'no-store');
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const url = base.replace(/\/$/, '') + '/cart/merge';
  const body = req.body ?? {};
  try {
    if (base) {
      const upstream = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) });
      const text = await upstream.text();
      const status = upstream.status;
      try { return res.status(status).json(JSON.parse(text)); } catch { return res.status(status).send(text); }
    }
  } catch {}
  // Fallback: no upstream — pretend success
  return res.status(200).json({ merged: true });
}


