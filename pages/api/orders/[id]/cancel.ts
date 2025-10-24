import type { NextApiRequest, NextApiResponse } from 'next'

/**
 * Проксирование отмены заказа в Core API.
 * Ожидает POST запрос и пересылает его в Core, возвращая статус и тело ответа.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  const { id } = req.query
  const orderId = Array.isArray(id) ? id[0] : id || ''

  res.setHeader('Cache-Control', 'no-store')

  if (!orderId) {
    return res.status(400).json({ error: 'order_id_required' })
  }

  const base =
    process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || 'http://localhost:8080/'
  const coreBase = base.endsWith('/') ? base : `${base}/`
  const url = new URL(`orders/${orderId}/cancel`, coreBase)

  try {
    const headers: HeadersInit = { accept: 'application/json' }

    if (req.headers.authorization) {
      headers['Authorization'] = String(req.headers.authorization)
    }

    const hasBody = req.body && Object.keys(req.body).length > 0
    if (hasBody) {
      headers['content-type'] = 'application/json'
    }

    const upstream = await fetch(url.toString(), {
      method: 'POST',
      headers,
      body: hasBody ? JSON.stringify(req.body) : undefined,
    })

    const text = await upstream.text()
    res.status(upstream.status)

    const contentType = upstream.headers.get('content-type') || 'application/json'
    res.setHeader('content-type', contentType)

    if (contentType.includes('application/json')) {
      try {
        const json = text ? JSON.parse(text) : null
        return res.json(json)
      } catch {
        return res.send(text)
      }
    }

    return res.send(text)
  } catch (e: any) {
    return res.status(502).json({ error: 'Bad Gateway', message: String(e?.message || e) })
  }
}


