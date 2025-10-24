import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Cart Items API proxy to Core with cookie-first approach
 * POST /api/cart/items - добавить или обновить позицию в корзине
 * 
 * Поддерживает:
 * - Cookie-first подход (HttpOnly cookies для cart_id)
 * - Fallback на cart_id query параметр
 * - ETag в ответах
 * - If-Match через тело запроса (if_match)
 * - Idempotency-Key для POST
 * - Обработку ошибок 401/403/409/422
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const upstreamUrl = base.replace(/\/$/, '') + '/cart/items';

  if (!base) {
    return res.status(503).json({ error: 'CORE_API_BASE_URL not configured' });
  }

  // Только POST поддерживается на этом endpoint
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const url = new URL(upstreamUrl);
    
    // Cookie-first подход: приоритет HttpOnly cookie, fallback на query параметр
    const cartIdFromCookie = req.cookies.cart_id;
    const cartIdFromQuery = String(req.query.cart_id || '');
    
    const cartId = cartIdFromCookie || cartIdFromQuery;
    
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

    // Обрабатываем cookie для cart_id при успешном ответе
    if (status === 200 || status === 201) {
      try {
        const data = JSON.parse(text);
        if (data.id || data.cart_id) {
          const cartId = data.id || data.cart_id;
          // Устанавливаем HttpOnly cookie для cart_id
          res.setHeader('Set-Cookie', `cart_id=${cartId}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`); // 30 дней
        }
      } catch (e) {
        // Игнорируем ошибки парсинга JSON
      }
    }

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
