/**
 * Утилиты для защиты маршрутов и обработки ошибок аутентификации
 */

import React from 'react'
import { Session, getSession, setSession } from './session'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useState } from 'react'

export interface AuthGuardOptions {
  redirectTo?: string
  requireAuth?: boolean
  onUnauthorized?: () => void
}

/**
 * Хук для защиты компонентов
 */
export function useAuthGuard(options: AuthGuardOptions = {}) {
  const router = useRouter()
  const [session, setSessionState] = useState<Session>(() => {
    if (typeof window === 'undefined') return null
    return getSession()
  })
  const [loading, setLoading] = useState(true)

  const {
    redirectTo = '/account',
    requireAuth = true,
    onUnauthorized
  } = options

  const syncSession = useCallback(() => {
    const current = getSession()
    setSessionState(current)
    return current
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      setLoading(false)
      return
    }

    const currentSession = syncSession()

    if (requireAuth && !currentSession) {
      if (onUnauthorized) {
        onUnauthorized()
      } else {
        void router.push(redirectTo)
      }
    }

    setLoading(false)
  }, [requireAuth, redirectTo, onUnauthorized, router, syncSession])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleStorage = () => {
      syncSession()
    }

    const handleVisibility = () => {
      if (!document.hidden) {
        syncSession()
      }
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', handleStorage)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', handleStorage)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [syncSession])

  const login = useCallback((nextSession: Session) => {
    setSession(nextSession)
    setSessionState(nextSession)
  }, [])

  const logout = useCallback(() => {
    setSession(null)
    setSessionState(null)
    void router.push('/')
  }, [router])

  const refresh = useCallback(() => {
    return syncSession()
  }, [syncSession])

  const isAuthenticated = useMemo(() => !!session, [session])

  return {
    session,
    loading,
    isAuthenticated,
    login,
    logout,
    refresh
  }
}

/**
 * Обработчик HTTP ошибок с автоматическим редиректом при 401/403
 */
export function handleAuthError(
  error: any,
  options: {
    onUnauthorized?: () => void
    onForbidden?: () => void
    redirectTo?: string
  } = {}
) {
  const { onUnauthorized, onForbidden, redirectTo = '/account' } = options

  if (error?.status === 401) {
    // Неавторизован
    console.warn('Unauthorized access detected')
    if (onUnauthorized) {
      onUnauthorized()
    } else {
      setSession(null)
      window.location.href = redirectTo
    }
    return true
  }

  if (error?.status === 403) {
    // Доступ запрещен
    console.warn('Forbidden access detected')
    if (onForbidden) {
      onForbidden()
    } else {
      // Можно показать модальное окно или редирект
      window.location.href = '/account?error=forbidden'
    }
    return true
  }

  return false
}

/**
 * Обертка для API вызовов с автоматической обработкой ошибок аутентификации
 */
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {},
  authOptions: {
    onUnauthorized?: () => void
    onForbidden?: () => void
  } = {}
): Promise<Response> {
  const session = getSession()
  
  // Добавляем токен авторизации если есть
  const headers = {
    ...options.headers,
    ...(session?.token && { Authorization: `Bearer ${session.token}` })
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers
    })

    // Обрабатываем ошибки аутентификации
    if (response.status === 401 || response.status === 403) {
      handleAuthError({ status: response.status }, authOptions)
    }

    return response
  } catch (error) {
    console.error('Fetch error:', error)
    throw error
  }
}

/**
 * Проверяет, авторизован ли пользователь
 */
export function isAuthenticated(): boolean {
  return !!getSession()
}

/**
 * Получает текущую сессию
 */
export function getCurrentSession(): Session {
  return getSession()
}

/**
 * Выход из системы с очисткой состояния
 */
export function logout(): void {
  setSession(null)
  
  // Очищаем дополнительные данные если нужно
  if (typeof window !== 'undefined') {
    // Можно очистить корзину, избранное и т.д.
    localStorage.removeItem('sf_cart')
    localStorage.removeItem('sf_favorites')
  }
}

/**
 * Компонент для отображения состояния загрузки
 */
export function AuthLoadingSpinner() {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '200px',
      fontSize: 16,
      color: '#6b7280'
    }}>
      Проверка авторизации...
    </div>
  )
}
