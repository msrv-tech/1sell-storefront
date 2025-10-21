import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email } = req.body

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email' })
  }

  try {
    // Генерируем OTP код (6 цифр)
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    
    // В реальном приложении здесь был бы вызов email сервиса
    // Для демо просто логируем код
    console.log(`OTP для ${email}: ${otp}`)
    
    // Сохраняем OTP в памяти (в продакшене использовать Redis или БД)
    if (!global.otpStore) {
      global.otpStore = new Map()
    }
    
    global.otpStore.set(email, {
      code: otp,
      expires: Date.now() + 5 * 60 * 1000, // 5 минут
      attempts: 0
    })

    // Эмулируем отправку email
    await new Promise(resolve => setTimeout(resolve, 1000))

    res.status(200).json({ 
      success: true, 
      message: 'OTP код отправлен на email',
      // В демо режиме показываем код (убрать в продакшене!)
      demo_otp: process.env.NODE_ENV === 'development' ? otp : undefined
    })
  } catch (error) {
    console.error('OTP send error:', error)
    res.status(500).json({ error: 'Failed to send OTP' })
  }
}
