import { withStore } from '../../../lib/server/store-api'

export default withStore(async (req, res, store) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email, password, action } = req.body

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email' })
  }

  const coreApiBase = store.coreBase('http://localhost:8080', false)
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
        const loginResponse = await store.fetchCore(buildAuthPath('login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        })

        if (!loginResponse.ok) {
          const errorText = await loginResponse.text()
          let errorData: any = {}
          try {
            errorData = errorText ? JSON.parse(errorText) : {}
          } catch {
            errorData = { message: errorText }
          }
          return res.status(loginResponse.status).json({ 
            error: errorData.message || 'Login failed' 
          })
        }

        const loginText = await loginResponse.text()
        let loginData: any = {}
        try {
          loginData = loginText ? JSON.parse(loginText) : {}
        } catch {
          loginData = { message: loginText }
        }
        return res.status(loginResponse.status).json(loginData)

      case 'register':
        if (!password) {
          return res.status(400).json({ error: 'Password is required' })
        }

        if (password.length < 8) {
          return res.status(400).json({ error: 'Password must be at least 8 characters' })
        }

        // Проксируем запрос регистрации в Core API
        const registerResponse = await store.fetchCore(buildAuthPath('register'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        })

        if (!registerResponse.ok) {
          const errorText = await registerResponse.text()
          let errorData: any = {}
          try {
            errorData = errorText ? JSON.parse(errorText) : {}
          } catch {
            errorData = { message: errorText }
          }
          return res.status(registerResponse.status).json({ 
            error: errorData.message || 'Registration failed' 
          })
        }

        const registerText = await registerResponse.text()
        let registerData: any = {}
        try {
          registerData = registerText ? JSON.parse(registerText) : {}
        } catch {
          registerData = { message: registerText }
        }
        return res.status(registerResponse.status).json(registerData)

      case 'check_email':
        // Проверяем существование email через Core API
        const checkResponse = await store.fetchCore(buildAuthPath('check-email'), {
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
})
