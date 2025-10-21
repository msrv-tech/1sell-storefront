import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email, otp } = req.body

  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and OTP are required' })
  }

  const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'

  try {
    // Проксируем запрос верификации OTP в Core API
    const response = await fetch(`${coreApiBase}/api/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return res.status(response.status).json({ 
        error: errorData.message || 'Invalid or expired OTP' 
      })
    }

    const data = await response.json()
    res.status(200).json(data)
  } catch (error) {
    console.error('OTP verify error:', error)
    res.status(500).json({ error: 'Failed to verify OTP' })
  }
}