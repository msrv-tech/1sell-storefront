import type { NextApiRequest, NextApiResponse } from "next";
import fetch from 'cross-fetch';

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
    // Dev/test fallback
    if (process.env.NODE_ENV !== 'production') {
      if (req.method === 'POST') {
        const cartId = String(req.query.cart_id || req.cookies.cart_id || 'dev-cart');
        res.setHeader('ETag', `W/"dev-${Date.now()}"`);
        return res.status(201).json({ id: cartId, items: [], total: 0 });
      }
    }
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

    // Проксируем Idempotency-Key (по OAS)
    const idem = req.headers['x-idempotency-key'] || req.headers['idempotency-key'];
    if (idem) {
      headers['Idempotency-Key'] = String(idem);
    }

    // Проксируем Authorization если есть
    if (req.headers.authorization) {
      headers['Authorization'] = String(req.headers.authorization);
    }

    // Читаем тело запроса самостоятельно, чтобы избежать 400 Invalid JSON от встроенного парсера
    let rawBody = '';
    try {
      for await (const chunk of req as any) {
        rawBody += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
      }
    } catch {
      rawBody = '';
    }
    let bodyObj: any = {};
    const nextParsed: any = (req as any).body;
    if (nextParsed) {
      if (typeof nextParsed === 'string') {
        try { bodyObj = JSON.parse(nextParsed); } catch { /* ignore, fallback below */ }
      } else if (typeof nextParsed === 'object') {
        bodyObj = nextParsed;
      }
    }
    if (!Object.keys(bodyObj).length) {
      if (rawBody && rawBody.trim().length > 0) {
        try {
          bodyObj = JSON.parse(rawBody);
        } catch (e) {
          console.error('cart/items: invalid json rawBody=', rawBody);
          return res.status(400).send('Invalid JSON');
        }
      }
    }

    // If-Match передается в теле запроса согласно OAS
    const upstream = await fetch(url.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyObj),
    });

    // Проксируем ETag обратно клиенту
    const etag = upstream.headers.get('etag');
    if (etag) {
      res.setHeader('ETag', etag);
    }

    let text = await upstream.text();
    let status = upstream.status;
    // Если корзина по cart_id отсутствует — очищаем cookie и пробуем повторно без cart_id
    if (status === 404) {
      res.setHeader('Set-Cookie', `cart_id=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
      const retryUrl = new URL(upstreamUrl);
      const retryUpstream = await fetch(retryUrl.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyObj),
      });
      text = await retryUpstream.text();
      status = retryUpstream.status;
    }
    console.log('cart/items upstream', { status, url: url.toString(), body: bodyObj });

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

// Отключаем встроенный bodyParser, чтобы принимать и разбирать сырое тело самостоятельно
export const config = {
  api: {
    bodyParser: false,
  },
};
