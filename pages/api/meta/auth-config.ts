import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'

  try {
    // Получаем конфигурацию аутентификации из Core API
    const response = await fetch(`${coreApiBase}/meta/auth-config`, {
      method: 'GET',
      headers: { 
        'Accept': 'application/json',
        'User-Agent': '1sell-storefront/1.0'
      }
    })

    if (!response.ok) {
      // Если Core API недоступен, возвращаем базовую конфигурацию
      console.warn('Core API meta endpoint unavailable, using fallback config')
      return res.status(200).json({
        auth_mode: 'otp',
        oauth_providers: ['google', 'vk'],
        access_ttl_seconds: 900,
        refresh_ttl_seconds: 2592000
      })
    }

    const config = await response.json()
    
    // Кэшируем конфигурацию на 60 секунд
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
    res.status(200).json(config)
  } catch (error) {
    console.error('Meta auth-config error:', error)
    
    // Fallback конфигурация при ошибке
    res.status(200).json({
      auth_mode: 'otp',
      oauth_providers: ['google', 'vk'],
      access_ttl_seconds: 900,
      refresh_ttl_seconds: 2592000
    })
  }
}
