import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Cart Items API proxy to Core
 * POST /api/cart/items - добавить или обновить позицию в корзине
 * 
 * Поддерживает:
 * - ETag в ответах
 * - If-Match через тело запроса (if_match)
 * - Idempotency-Key для POST
 * - Обработку ошибок 401/403/409/422
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const upstreamUrl = base.replace(/\/$/, '') + '/cart/items';

  // Dev fallback без настроенного CORE_API
  if (!base) {
    const id = String(req.query.cart_id || '');
    if (!id) return res.status(400).json({ error: 'cart_id required' });
    
    if (req.method === 'POST') {
      const etag = `"${Date.now()}"`;
      res.setHeader('ETag', etag);
      return res.status(201).json({ id, items: [], total: 0 });
    }
    
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  // Только POST поддерживается на этом endpoint
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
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

    // Проксируем Idempotency-Key
    if (req.headers['idempotency-key']) {
      headers['Idempotency-Key'] = String(req.headers['idempotency-key']);
    }

    // Проксируем Authorization если есть
    if (req.headers.authorization) {
      headers['Authorization'] = String(req.headers.authorization);
    }

    // If-Match передается в теле запроса согласно OAS
    const upstream = await fetch(url.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify(req.body ?? {}),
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
    console.error('Cart items API proxy error:', e);
    return res.status(502).json({ error: 'upstream_failed', message: String(e) });
  }
}
