import type { NextApiRequest, NextApiResponse } from "next";
import fetch from 'cross-fetch';

/**
 * Cart API proxy to Core with cookie-first approach
 * GET /api/cart - получить текущую корзину
 * POST /api/cart - заменить всю корзину
 * 
 * Поддерживает:
 * - Cookie-first подход (HttpOnly cookies для cart_id)
 * - Fallback на cart_id query параметр
 * - ETag в ответах
 * - If-Match для оптимистичной блокировки
 * - Idempotency-Key для POST
 * - Обработку ошибок 401/403/409/422
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const upstreamUrl = base.replace(/\/$/, '') + '/cart';

  // Для GET cart_id опционален — backend сам определит корзину по cookie/сессии

  // Только GET и POST поддерживаются
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).end('Method Not Allowed');
  }

  if (!base) {
    // Dev/test fallback
    if (process.env.NODE_ENV !== 'production') {
      if (req.method === 'GET') {
        const cartId = String(req.query.cart_id || req.cookies.cart_id || 'dev-cart');
        res.setHeader('ETag', `W/"dev-${Date.now()}"`);
        return res.status(200).json({ id: cartId, items: [], total: 0 });
      }
    }
    return res.status(503).json({ error: 'CORE_API_BASE_URL not configured' });
  }

  try {
    const url = new URL(upstreamUrl);
    
    // Для GET: cookie-first подход, fallback на cart_id query параметр
    if (req.method === 'GET') {
      const cartIdFromCookie = req.cookies.cart_id;
      const cartIdFromQuery = String(req.query.cart_id || '');
      const cartId = cartIdFromCookie || cartIdFromQuery;
      if (cartId) url.searchParams.set('cart_id', cartId);
    }

    // Подготовка заголовков для проксирования
    const headers: HeadersInit = {
      'content-type': 'application/json',
      'accept': 'application/json',
    };

    // Проксируем Idempotency-Key для POST
    if (req.method === 'POST' && req.headers['idempotency-key']) {
      headers['Idempotency-Key'] = String(req.headers['idempotency-key']);
    }

    // Проксируем If-Match для оптимистичной блокировки
    if (req.headers['if-match']) {
      headers['If-Match'] = String(req.headers['if-match']);
    }

    // Проксируем Authorization если есть
    if (req.headers.authorization) {
      headers['Authorization'] = String(req.headers.authorization);
    }

    const upstream = await fetch(url.toString(), {
      method: req.method,
      headers,
      body: req.method === 'POST' ? JSON.stringify(req.body ?? {}) : undefined,
    });

    // Проксируем ETag обратно клиенту
    const etag = upstream.headers.get('etag');
    if (etag) {
      res.setHeader('ETag', etag);
    }

    let text = await upstream.text();
    let status = upstream.status;

    // Если корзина по cart_id отсутствует (404) — очищаем cookie и пробуем ещё раз без cart_id
    if (status === 404 && (req.method === 'GET' || req.method === 'POST')) {
      res.setHeader('Set-Cookie', `cart_id=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
      const retryUrl = new URL(upstreamUrl);
      // без cart_id
      const retryUpstream = await fetch(retryUrl.toString(), {
        method: req.method,
        headers,
        body: req.method === 'POST' ? JSON.stringify(req.body ?? {}) : undefined,
      });
      text = await retryUpstream.text();
      status = retryUpstream.status;
    }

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

    // Обрабатываем специфичные ошибки согласно acceptance criteria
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
    console.error('Cart API proxy error:', e);
    return res.status(502).json({ error: 'upstream_failed', message: String(e) });
  }
}
