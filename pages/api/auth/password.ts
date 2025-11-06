import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email, password, action } = req.body

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email' })
  }

  const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'
  const baseUrl = coreApiBase.endsWith('/') ? coreApiBase : coreApiBase + '/'
  // Используем URL конструктор для правильного формирования пути
  const buildAuthPath = (endpoint: string) => new URL(`auth/${endpoint}`, baseUrl).toString()
  
  try {
    switch (action) {
      case 'login':
        if (!password) {
          return res.status(400).json({ error: 'Password is required' })
        }

        // Проксируем запрос в Core API
        const loginResponse = await fetch(buildAuthPath('login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        })

        if (!loginResponse.ok) {
          const errorData = await loginResponse.json().catch(() => ({}))
          return res.status(loginResponse.status).json({ 
            error: errorData.message || 'Login failed' 
          })
        }

        const loginData = await loginResponse.json()
        return res.status(200).json(loginData)

      case 'register':
        if (!password) {
          return res.status(400).json({ error: 'Password is required' })
        }

        if (password.length < 6) {
          return res.status(400).json({ error: 'Password must be at least 6 characters' })
        }

        // Проксируем запрос регистрации в Core API
        const registerResponse = await fetch(buildAuthPath('register'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        })

        if (!registerResponse.ok) {
          const errorData = await registerResponse.json().catch(() => ({}))
          return res.status(registerResponse.status).json({ 
            error: errorData.message || 'Registration failed' 
          })
        }

        const registerData = await registerResponse.json()
        return res.status(201).json(registerData)

      case 'check_email':
        // Проверяем существование email через Core API
        const checkResponse = await fetch(buildAuthPath('check-email'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        })

        if (!checkResponse.ok) {
          return res.status(200).json({ exists: false, canRegister: true })
        }

        const checkData = await checkResponse.json()
        return res.status(200).json(checkData)

      default:
        return res.status(400).json({ error: 'Invalid action' })
    }
  } catch (error) {
    console.error('Password auth error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
