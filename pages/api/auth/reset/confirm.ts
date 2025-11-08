import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email, code, new_password: newPassword } = req.body ?? {}

  if (!email || typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email' })
  }

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Reset code is required' })
  }

  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' })
  }

  const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'
  const baseUrl = coreApiBase.endsWith('/') ? coreApiBase : `${coreApiBase}/`

  try {
    const upstream = await fetch(new URL('auth/reset/confirm', baseUrl).toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, new_password: newPassword }),
    })

    const text = await upstream.text()

    if (!text) {
      return res.status(upstream.status).end()
    }

    try {
      const json = JSON.parse(text)
      return res.status(upstream.status).json(json)
    } catch {
      return res.status(upstream.status).send(text)
    }
  } catch (error) {
    console.error('Password reset confirm error:', error)
    return res.status(503).json({ error: 'Core API unavailable' })
  }
}


