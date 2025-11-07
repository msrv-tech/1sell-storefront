import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const coreApiBase = process.env.CORE_API_BASE_URL || 'http://localhost:8080'
  const query = typeof req.query.q === 'string' ? req.query.q : (Array.isArray(req.query.q) ? req.query.q[0] : '')
  const country = typeof req.query.country === 'string' ? req.query.country : (Array.isArray(req.query.country) ? req.query.country[0] : 'RU')

  if (!query || query.trim().length === 0) {
    return res.status(400).json({ error: 'Query parameter "q" is required' })
  }

  try {
    // Если CORE_API_BASE_URL уже содержит /api/v1, используем путь без префикса
    const baseUrl = coreApiBase.endsWith('/') ? coreApiBase.slice(0, -1) : coreApiBase
    let url: URL
    if (baseUrl.includes('/api/v1')) {
      // Базовый URL уже содержит /api/v1, добавляем только путь endpoint
      url = new URL(`${baseUrl}/utils/address/suggest`)
    } else {
      // Базовый URL не содержит /api/v1, добавляем полный путь
      url = new URL(`${baseUrl}/api/v1/utils/address/suggest`)
    }
    url.searchParams.set('q', query)
    url.searchParams.set('country', country)

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { 
        'Accept': 'application/json',
        'User-Agent': '1sell-storefront/1.0'
      }
    })

    // Копируем статус
    res.status(response.status)

    // Копируем заголовки, особенно RateLimit-* для обработки на клиенте
    response.headers.forEach((value, key) => {
      if (key.toLowerCase().startsWith('ratelimit-') || key.toLowerCase() === 'retry-after') {
        res.setHeader(key, value)
      }
    })

    const text = await response.text()
    
    if (!response.ok) {
      // Пробрасываем ошибки от Core API
      try {
        const error = JSON.parse(text)
        return res.json(error)
      } catch {
        return res.status(response.status).json({ error: text || 'Request failed' })
      }
    }

    res.setHeader('Content-Type', 'application/json')
    res.end(text)
  } catch (error) {
    console.error('Address suggest error:', error)
    return res.status(503).json({ error: 'Core API unavailable' })
  }
}

