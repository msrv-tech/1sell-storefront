import type { NextApiRequest, NextApiResponse } from 'next'
import { setSession } from '../../../lib/session'

/**
 * Headless API для автоматизации и тестирования
 * Позволяет программно входить в систему без UI
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { action, email, otp } = req.body

  try {
    switch (action) {
      case 'send_otp':
        if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          return res.status(400).json({ error: 'Invalid email' })
        }

        // Генерируем OTP код
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString()
        
        // Сохраняем OTP в памяти
        if (!global.otpStore) {
          global.otpStore = new Map()
        }
        
        global.otpStore.set(email, {
          code: otpCode,
          expires: Date.now() + 5 * 60 * 1000, // 5 минут
          attempts: 0
        })

        return res.status(200).json({ 
          success: true, 
          otp: otpCode, // Возвращаем код для headless использования
          message: 'OTP generated successfully'
        })

      case 'verify_otp':
        if (!email || !otp) {
          return res.status(400).json({ error: 'Email and OTP are required' })
        }

        // Проверяем OTP
        if (!global.otpStore || !global.otpStore.has(email)) {
          return res.status(400).json({ error: 'OTP not found or expired' })
        }

        const otpData = global.otpStore.get(email)
        if (!otpData) {
          global.otpStore.delete(email)
          return res.status(400).json({ error: 'OTP not found or expired' })
        }
        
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

        // Успешная верификация
        global.otpStore.delete(email)
        const session = { email, token: `headless_${Date.now()}_${Math.random()}` }
        
        return res.status(200).json({ 
          success: true, 
          session,
          message: 'Authentication successful'
        })

      case 'login_direct':
        // Прямой вход без OTP (для тестирования)
        if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          return res.status(400).json({ error: 'Invalid email' })
        }

        const directSession = { email, token: `direct_${Date.now()}_${Math.random()}` }
        
        return res.status(200).json({ 
          success: true, 
          session: directSession,
          message: 'Direct login successful'
        })

      case 'logout':
        // Выход из системы
        return res.status(200).json({ 
          success: true, 
          message: 'Logout successful'
        })

      default:
        return res.status(400).json({ error: 'Invalid action' })
    }
  } catch (error) {
    console.error('Headless auth error:', error)
    return res.status(500).json({ error: 'Internal server error' })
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
