import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || 'http://localhost:8080/'
  const coreBase = base.endsWith('/') ? base : base + '/'
  const { id } = req.query
  const orderId = Array.isArray(id) ? id[0] : id || ''
  const url = new URL(`orders/${orderId}`, coreBase)
  try {
    const upstream = await fetch(url.toString(), { headers: { accept: 'application/json' } })
    const text = await upstream.text()
    res.status(upstream.status)
    res.setHeader('content-type', upstream.headers.get('content-type') || 'application/json')
    res.send(text)
  } catch (e: any) {
    res.status(502).json({ error: 'Bad Gateway', message: String(e?.message || e) })
  }
}


