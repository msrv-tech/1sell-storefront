import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'

  try {
    // Если CORE_API_BASE_URL уже содержит /api/v1, используем путь без префикса
    const baseUrl = coreApiBase.endsWith('/') ? coreApiBase.slice(0, -1) : coreApiBase
    const url = baseUrl.includes('/api/v1') 
      ? `${baseUrl}/meta/address-config`
      : `${baseUrl}/api/v1/meta/address-config`
    
    // Получаем конфигурацию адреса из Core API
    const response = await fetch(url, {
      method: 'GET',
      headers: { 
        'Accept': 'application/json',
        'User-Agent': '1sell-storefront/1.0'
      }
    })

    if (!response.ok) {
      console.error('Core API meta address-config endpoint unavailable')
      return res.status(503).json({ error: 'Core API unavailable' })
    }

    const config = await response.json()
    
    // Кэшируем конфигурацию на 60 секунд
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
    res.status(200).json(config)
  } catch (error) {
    console.error('Meta address-config error:', error)
    return res.status(503).json({ error: 'Core API unavailable' })
  }
}

