import type { NextApiRequest, NextApiResponse } from 'next'

// Mock cancel endpoint: acknowledges cancellation without touching Core
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method Not Allowed' })
  }
  const { id } = req.query
  const orderId = Array.isArray(id) ? id[0] : id || ''
  res.setHeader('Cache-Control', 'no-store')
  return res.status(200).json({ id: orderId, status: 'cancelled' })
}


