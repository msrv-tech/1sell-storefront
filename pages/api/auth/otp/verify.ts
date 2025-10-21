import type { NextApiRequest, NextApiResponse } from 'next'
import { setSession } from '../../../../lib/session'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email, otp } = req.body

  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and OTP are required' })
  }

  try {
    // Проверяем OTP
    if (!global.otpStore || !global.otpStore.has(email)) {
      return res.status(400).json({ error: 'OTP not found or expired' })
    }

    const otpData = global.otpStore.get(email)
    
    // Проверяем срок действия
    if (Date.now() > otpData.expires) {
      global.otpStore.delete(email)
      return res.status(400).json({ error: 'OTP expired' })
    }

    // Проверяем количество попыток
    if (otpData.attempts >= 3) {
      global.otpStore.delete(email)
      return res.status(400).json({ error: 'Too many attempts' })
    }

    // Проверяем код
    if (otpData.code !== otp) {
      otpData.attempts++
      global.otpStore.set(email, otpData)
      return res.status(400).json({ error: 'Invalid OTP' })
    }

    // Успешная верификация - удаляем OTP
    global.otpStore.delete(email)

    // Создаем сессию
    const session = { email, token: `token_${Date.now()}_${Math.random()}` }
    
    // В реальном приложении здесь был бы JWT токен
    // Для демо просто возвращаем сессию
    res.status(200).json({ 
      success: true, 
      message: 'Authentication successful',
      session
    })
  } catch (error) {
    console.error('OTP verify error:', error)
    res.status(500).json({ error: 'Failed to verify OTP' })
  }
}

// Типы для глобального хранилища OTP
declare global {
  var otpStore: Map<string, {
    code: string
    expires: number
    attempts: number
  }> | undefined
}
