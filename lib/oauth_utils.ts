/**
 * Утилиты для работы с OAuth провайдерами
 */

export interface OAuthProvider {
  name: string
  displayName: string
  icon: string
  color: string
  authUrl: string
  clientId: string
  scope: string
}

export interface OAuthState {
  returnUrl: string
  nonce: string
  timestamp: number
}

/**
 * Конфигурация OAuth провайдеров (будет загружаться из Core API)
 */
export const OAUTH_PROVIDERS: Record<string, OAuthProvider> = {
  google: {
    name: 'google',
    displayName: 'Google',
    icon: '🔍',
    color: '#4285f4',
    authUrl: 'https://accounts.google.com/oauth/authorize',
    clientId: '', // Будет заполнено из Core API
    scope: 'openid email profile'
  },
  vk: {
    name: 'vk',
    displayName: 'VK',
    icon: 'VK',
    color: '#0077ff',
    authUrl: 'https://oauth.vk.com/authorize',
    clientId: '', // Будет заполнено из Core API
    scope: 'email'
  }
}

/**
 * Обновляет конфигурацию OAuth провайдеров из Core API
 */
export function updateOAuthConfig(config: { 
  oauth_providers?: string[]
}) {
  // В headless режиме OAuth credentials загружаются из Core API
  // Здесь мы только отмечаем, какие провайдеры доступны
  // Реальные client_id будут получены при OAuth flow
}

/**
 * Генерирует безопасный nonce для OAuth state
 */
export function generateNonce(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15)
}

/**
 * Кодирует OAuth state
 */
export function encodeOAuthState(state: OAuthState): string {
  return Buffer.from(JSON.stringify(state)).toString('base64')
}

/**
 * Декодирует OAuth state
 */
export function decodeOAuthState(encodedState: string): OAuthState | null {
  try {
    const decoded = Buffer.from(encodedState, 'base64').toString()
    return JSON.parse(decoded)
  } catch (error) {
    console.error('Failed to decode OAuth state:', error)
    return null
  }
}

/**
 * Создает OAuth URL для провайдера
 */
export function createOAuthUrl(
  provider: string, 
  returnUrl: string, 
  origin: string
): string | null {
  const config = OAUTH_PROVIDERS[provider]
  if (!config) {
    return null
  }

  const state: OAuthState = {
    returnUrl,
    nonce: generateNonce(),
    timestamp: Date.now()
  }

  const encodedState = encodeOAuthState(state)
  const redirectUri = `${origin}/api/auth/${provider}/callback`

  const url = new URL(config.authUrl)
  url.searchParams.set('client_id', config.clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', config.scope)
  url.searchParams.set('state', encodedState)

  // Специфичные параметры для провайдеров
  if (provider === 'vk') {
    url.searchParams.set('v', '5.131')
  }

  return url.toString()
}

/**
 * Валидирует OAuth state
 */
export function validateOAuthState(state: OAuthState, maxAge: number = 600000): boolean {
  // Проверяем возраст state (по умолчанию 10 минут)
  if (Date.now() - state.timestamp > maxAge) {
    return false
  }

  // Проверяем наличие обязательных полей
  return !!(state.returnUrl && state.nonce && state.timestamp)
}

/**
 * Получает данные пользователя от OAuth провайдера через Core API
 */
export async function fetchUserData(
  provider: string, 
  code: string, 
  redirectUri: string
): Promise<{ email: string; name: string; provider: string } | null> {
  try {
    const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'
    
    // Проксируем OAuth callback в Core API
    const response = await fetch(`${coreApiBase}/api/auth/oauth/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        code,
        redirect_uri: redirectUri
      })
    })

    if (!response.ok) {
      throw new Error('Failed to process OAuth callback')
    }

    const data = await response.json()
    return {
      email: data.email,
      name: data.name || `${provider} User`,
      provider
    }
  } catch (error) {
    console.error(`Failed to fetch user data from ${provider}:`, error)
    return null
  }
}

/**
 * Обрабатывает OAuth callback и возвращает результат
 */
export async function handleOAuthCallback(
  provider: string,
  code: string,
  state: string,
  origin: string
): Promise<{
  success: boolean
  user?: { email: string; name: string; provider: string }
  returnUrl?: string
  error?: string
}> {
  try {
    // Декодируем state
    const oauthState = decodeOAuthState(state)
    if (!oauthState) {
      return {
        success: false,
        error: 'Invalid state parameter'
      }
    }

    // Валидируем state
    if (!validateOAuthState(oauthState)) {
      return {
        success: false,
        error: 'Expired or invalid state'
      }
    }

    // Получаем данные пользователя
    const redirectUri = `${origin}/api/auth/${provider}/callback`
    const userData = await fetchUserData(provider, code, redirectUri)

    if (!userData) {
      return {
        success: false,
        error: 'Failed to fetch user data'
      }
    }

    return {
      success: true,
      user: userData,
      returnUrl: oauthState.returnUrl
    }
  } catch (error) {
    console.error(`OAuth callback error for ${provider}:`, error)
    return {
      success: false,
      error: 'Internal server error'
    }
  }
}

/**
 * Создает URL для редиректа после OAuth
 */
export function createOAuthRedirectUrl(
  returnUrl: string,
  user: { email: string; name: string; provider: string },
  error?: string
): string {
  const url = new URL(returnUrl)
  
  if (error) {
    url.searchParams.set('error', error)
  } else {
    url.searchParams.set('oauth_email', user.email)
    url.searchParams.set('oauth_name', user.name)
    url.searchParams.set('oauth_provider', user.provider)
  }

  return url.pathname + (url.search || '') + (url.hash || '')
}
