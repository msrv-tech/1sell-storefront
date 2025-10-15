import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const { product_id, offer_id } = req.query;

  if (!base) {
    return res.status(503).json({ 
      error: 'service_unavailable', 
      message: 'Core API не настроен. Переменная CORE_API_BASE_URL не установлена.' 
    });
  }

  try {
    const url = new URL(base.replace(/\/$/, '') + '/catalog/prices');
    
    // Добавляем query параметры
    if (product_id) url.searchParams.set('product_id', String(product_id));
    if (offer_id) url.searchParams.set('offer_id', String(offer_id));

    const upstream = await fetch(url.toString(), {
      method: 'GET',
      headers: { 
        'accept': 'application/json',
        'x-requested-with': 'storefront'
      },
    });

    const text = await upstream.text();
    const status = upstream.status;

    // Проксируем ответ от Core API
    res.status(status);
    res.setHeader('content-type', upstream.headers.get('content-type') || 'application/json');
    
    if (upstream.ok) {
      res.setHeader('cache-control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=120');
    }

    try {
      return res.json(JSON.parse(text));
    } catch {
      return res.send(text);
    }
  } catch (e) {
    console.error('Prices API proxy error:', e);
    return res.status(502).json({ 
      error: 'upstream_failed', 
      message: `Ошибка подключения к Core API: ${String(e)}` 
    });
  }
}

