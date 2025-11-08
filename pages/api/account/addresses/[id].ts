import type { NextApiRequest, NextApiResponse } from 'next'

const CORE_API_BASE_URL =
  process.env.CORE_API_BASE_URL ||
  process.env.NEXT_PUBLIC_CORE_API_BASE_URL ||
  'http://localhost:8080'

const resolveCoreUrl = (path: string) => {
  const base = CORE_API_BASE_URL.endsWith('/') ? CORE_API_BASE_URL.slice(0, -1) : CORE_API_BASE_URL
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

const buildHeaders = (req: NextApiRequest): Headers => {
  const headers = new Headers({
    accept: 'application/json',
    'user-agent': '1sell-storefront/1.0',
  })

  const authHeader = req.headers.authorization
  if (authHeader) {
    headers.set('authorization', Array.isArray(authHeader) ? authHeader[0] : authHeader)
  }

  return headers
}

const mergeHeaders = (base: Headers, extra?: HeadersInit): Headers => {
  const headers = new Headers(base)
  if (extra) {
    const extraHeaders = extra instanceof Headers ? extra : new Headers(extra)
    extraHeaders.forEach((value, key) => {
      headers.set(key, value)
    })
  }
  return headers
}

const forward = async (
  req: NextApiRequest,
  res: NextApiResponse,
  path: string,
  init: RequestInit = {}
) => {
  try {
    const headers = mergeHeaders(buildHeaders(req), init.headers)
    const response = await fetch(resolveCoreUrl(path), {
      ...init,
      headers,
    })

    if (response.status === 204) {
      res.status(204).end()
      return
    }

    const text = await response.text()
    res.status(response.status)
    const contentType = response.headers.get('content-type') || 'application/json'
    res.setHeader('content-type', contentType)
    res.send(text)
  } catch (error) {
    console.error('Core API address proxy error:', error)
    res.status(502).json({ error: 'Core API unavailable' })
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query
  if (typeof id !== 'string' || !id) {
    return res.status(400).json({ error: 'Address id is required' })
  }

  const path = `/account/addresses/${encodeURIComponent(id)}`

  if (req.method === 'PATCH') {
    return forward(req, res, path, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req.body ?? {}),
    })
  }

  if (req.method === 'DELETE') {
    return forward(req, res, path, {
      method: 'DELETE',
    })
  }

  res.setHeader('Allow', 'PATCH,DELETE')
  return res.status(405).json({ error: 'Method Not Allowed' })
}
