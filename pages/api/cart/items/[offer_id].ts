import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Cart Item API proxy to Core
 * PATCH /api/cart/items/{offer_id} - изменить количество позиции
 * DELETE /api/cart/items/{offer_id} - удалить позицию
 * 
 * Поддерживает:
 * - ETag в ответах
 * - If-Match через тело запроса (if_match) для PATCH
 * - Обработку ошибок 401/403/409/422
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  
  const { offer_id } = req.query;
  
  if (!offer_id || typeof offer_id !== 'string') {
    return res.status(400).json({ error: 'offer_id required' });
  }

  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const upstreamUrl = base.replace(/\/$/, '') + `/cart/items/${encodeURIComponent(offer_id)}`;

  // Dev fallback без настроенного CORE_API
  if (!base) {
    const id = String(req.query.cart_id || 'dev_cart');
    const etag = `"${Date.now()}"`;
    res.setHeader('ETag', etag);
    
    if (req.method === 'PATCH') {
      return res.status(200).json({ id, items: [], total: 0 });
    }
    if (req.method === 'DELETE') {
      return res.status(200).json({ id, items: [], total: 0 });
    }
    
    res.setHeader('Allow', 'PATCH, DELETE');
    return res.status(405).end('Method Not Allowed');
  }

  // Только PATCH и DELETE поддерживаются
  if (req.method !== 'PATCH' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'PATCH, DELETE');
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const url = new URL(upstreamUrl);
    
    // Добавляем cart_id в query параметры если есть
    const cartId = String(req.query.cart_id || '');
    if (cartId) {
      url.searchParams.set('cart_id', cartId);
    }

    // Подготовка заголовков для проксирования
    const headers: HeadersInit = {
      'content-type': 'application/json',
      'accept': 'application/json',
    };

    // Проксируем Authorization если есть
    if (req.headers.authorization) {
      headers['Authorization'] = String(req.headers.authorization);
    }

    const upstream = await fetch(url.toString(), {
      method: req.method,
      headers,
      // If-Match для PATCH передается в теле согласно OAS
      body: req.method === 'PATCH' ? JSON.stringify(req.body ?? {}) : undefined,
    });

    // Проксируем ETag обратно клиенту
    const etag = upstream.headers.get('etag');
    if (etag) {
      res.setHeader('ETag', etag);
    }

    const text = await upstream.text();
    const status = upstream.status;

    // Обрабатываем специфичные ошибки
    if (status === 401 || status === 403 || status === 409 || status === 422) {
      try {
        return res.status(status).json(JSON.parse(text));
      } catch {
        return res.status(status).json({ error: `http_${status}`, message: text });
      }
    }

    // Для остальных статусов
    try {
      return res.status(status).json(JSON.parse(text));
    } catch {
      return res.status(status).send(text);
    }
  } catch (e) {
    console.error('Cart item API proxy error:', e);
    return res.status(502).json({ error: 'upstream_failed', message: String(e) });
  }
}

