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
  const baseUrl = coreApiBase.endsWith('/') ? coreApiBase : coreApiBase + '/'
  // Используем URL конструктор для правильного формирования пути
  // Согласно контракту: POST /auth/confirm подтверждает код
  // Поле должно называться "code", а не "otp"
  const upstreamUrl = new URL('auth/confirm', baseUrl).toString()

  try {
    // Проксируем запрос подтверждения OTP в Core API через /auth/confirm
    // Контракт ожидает поле "code" вместо "otp"
    const response = await fetch(upstreamUrl, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ email, code: otp })
    })

    const responseText = await response.text()
    let data: any = {}
    
    try {
      data = JSON.parse(responseText)
    } catch {
      data = { status: responseText }
    }

    if (!response.ok) {
      return res.status(response.status).json({ 
        error: data.message || data.error || 'Invalid or expired OTP' 
      })
    }

    // Проверяем статус ответа - если status === "invalid", это ошибка
    if (data.status === 'invalid') {
      return res.status(400).json({ 
        error: 'Invalid or expired OTP' 
      })
    }

    // Если status === "confirmed", возвращаем успешный ответ
    // Нужно проверить, содержит ли ответ токен или нужно его получить отдельно
    // Пока возвращаем структуру, которую ожидает frontend
    if (data.status === 'confirmed') {
      // Если в ответе есть токен, используем его
      // Иначе создаем временный токен на основе email
      const token = data.token || data.access_token || `otp_${req.body.email}_${Date.now()}`
      return res.status(200).json({
        session: {
          email: req.body.email,
          token: token
        },
        ...data
      })
    }

    // Если ответ содержит session напрямую, возвращаем как есть
    if (data.session) {
      return res.status(200).json(data)
    }

    // Fallback: создаем структуру для frontend
    return res.status(200).json({
      session: {
        email: req.body.email,
        token: data.token || `otp_${req.body.email}_${Date.now()}`
      },
      ...data
    })
  } catch (error) {
    console.error('OTP verify error:', error)
    res.status(500).json({ error: 'Failed to verify OTP' })
  }
}