import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email } = req.body

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email' })
  }

  const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'
  const baseUrl = coreApiBase.endsWith('/') ? coreApiBase : coreApiBase + '/'
  // Используем URL конструктор для правильного формирования пути
  // Согласно контракту: POST /auth/signup отправляет OTP (пароль опционален)
  const upstreamUrl = new URL('auth/signup', baseUrl).toString()

  try {
    // Проксируем запрос отправки OTP в Core API через /auth/signup
    // Пароль не требуется для OTP режима
    const response = await fetch(upstreamUrl, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ email })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return res.status(response.status).json({ 
        error: errorData.message || 'Failed to send OTP' 
      })
    }

    const data = await response.json()
    res.status(200).json(data)
  } catch (error) {
    console.error('OTP send error:', error)
    res.status(500).json({ error: 'Failed to send OTP' })
  }
}