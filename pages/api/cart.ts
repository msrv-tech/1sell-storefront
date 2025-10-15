import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Cart API proxy to Core
 * GET /api/cart - получить текущую корзину
 * POST /api/cart - заменить всю корзину
 * 
 * Поддерживает:
 * - ETag в ответах
 * - If-Match для оптимистичной блокировки
 * - Idempotency-Key для POST
 * - Обработку ошибок 401/403/409/422
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';
  const upstreamUrl = base.replace(/\/$/, '') + '/cart';

  // Dev fallback без настроенного CORE_API
  if (!base) {
    if (req.method === 'POST') {
      const id = `c_${Math.random().toString(36).slice(2)}_${Date.now()}`;
      const etag = `"${Date.now()}"`;
      res.setHeader('ETag', etag);
      return res.status(201).json({ id, items: [], total: 0 });
    }
    if (req.method === 'GET') {
      const id = String(req.query.cart_id || '');
      if (!id) return res.status(400).json({ error: 'cart_id required' });
      const etag = `"${Date.now()}"`;
      res.setHeader('ETag', etag);
      return res.status(200).json({ id, items: [], total: 0 });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const url = new URL(upstreamUrl);
    
    // Для GET добавляем cart_id в query параметры
    if (req.method === 'GET') {
      const id = String(req.query.cart_id || '');
      if (!id) return res.status(400).json({ error: 'cart_id required' });
      url.searchParams.set('cart_id', id);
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

    const text = await upstream.text();
    const status = upstream.status;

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
