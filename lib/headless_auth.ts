/**
 * Утилиты для headless аутентификации
 * Используются в тестах и автоматизации
 */

export interface AuthSession {
  email: string
  token: string
}

export interface HeadlessAuthResponse {
  success: boolean
  session?: AuthSession
  otp?: string
  message?: string
  error?: string
}

/**
 * Отправляет OTP код на email (headless)
 */
export async function sendOTPHeadless(email: string): Promise<HeadlessAuthResponse> {
  try {
    const response = await fetch('/api/auth/headless', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send_otp',
        email
      })
    })

    return await response.json()
  } catch (error) {
    return {
      success: false,
      error: 'Network error'
    }
  }
}

/**
 * Проверяет OTP код (headless)
 */
export async function verifyOTPHeadless(email: string, otp: string): Promise<HeadlessAuthResponse> {
  try {
    const response = await fetch('/api/auth/headless', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'verify_otp',
        email,
        otp
      })
    })

    return await response.json()
  } catch (error) {
    return {
      success: false,
      error: 'Network error'
    }
  }
}

/**
 * Прямой вход без OTP (для тестирования)
 */
export async function loginDirectHeadless(email: string): Promise<HeadlessAuthResponse> {
  try {
    const response = await fetch('/api/auth/headless', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'login_direct',
        email
      })
    })

    return await response.json()
  } catch (error) {
    return {
      success: false,
      error: 'Network error'
    }
  }
}

/**
 * Выход из системы (headless)
 */
export async function logoutHeadless(): Promise<HeadlessAuthResponse> {
  try {
    const response = await fetch('/api/auth/headless', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'logout'
      })
    })

    return await response.json()
  } catch (error) {
    return {
      success: false,
      error: 'Network error'
    }
  }
}

/**
 * Полный цикл OTP аутентификации (headless)
 */
export async function authenticateWithOTP(email: string): Promise<HeadlessAuthResponse> {
  // Отправляем OTP
  const sendResult = await sendOTPHeadless(email)
  if (!sendResult.success) {
    return sendResult
  }

  // Проверяем OTP
  if (!sendResult.otp) {
    return {
      success: false,
      error: 'OTP not received'
    }
  }

  const verifyResult = await verifyOTPHeadless(email, sendResult.otp)
  return verifyResult
}

/**
 * Утилита для тестов - быстрый вход
 */
export async function quickLogin(email: string = 'test@example.com'): Promise<AuthSession | null> {
  const result = await loginDirectHeadless(email)
  return result.success && result.session ? result.session : null
}
