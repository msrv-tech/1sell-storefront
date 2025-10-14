import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const upstreamUrl = base.replace(/\/$/, '') + '/cart';

  if (!base) {
    // Без настроенного CORE_API — отвечаем минимальной заглушкой для dev
    if (req.method === 'POST') {
      const id = `c_${Math.random().toString(36).slice(2)}_${Date.now()}`;
      return res.status(201).json({ id, items: [], total: 0 });
    }
    if (req.method === 'GET') {
      const id = String(req.query.cart_id || '');
      if (!id) return res.status(400).json({ error: 'cart_id required' });
      return res.status(200).json({ id, items: [], total: 0 });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const url = new URL(upstreamUrl);
    if (req.method === 'GET') {
      const id = String(req.query.cart_id || '');
      if (!id) return res.status(400).json({ error: 'cart_id required' });
      url.searchParams.set('cart_id', id);
    }
    const upstream = await fetch(url.toString(), {
      method: req.method,
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: req.method === 'POST' ? JSON.stringify(req.body ?? {}) : undefined,
    });
    const text = await upstream.text();
    const status = upstream.status;
    try { return res.status(status).json(JSON.parse(text)); } catch { return res.status(status).send(text); }
  } catch (e) {
    return res.status(502).json({ error: 'upstream_failed' });
  }
}


