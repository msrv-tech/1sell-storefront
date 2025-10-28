import { NextRequest } from 'next/server'
import { middleware } from '../middleware'
import { SESSION_COOKIE_NAME } from '../lib/server/session-token'
import { createHmac, webcrypto } from 'crypto'

describe('middleware аутентификации', () => {
  const TEST_SECRET = 'test-secret'

  beforeAll(() => {
    process.env.AUTH_JWT_SECRET = TEST_SECRET
    if (!globalThis.crypto || !globalThis.crypto.subtle) {
      Object.defineProperty(globalThis, 'crypto', {
        value: webcrypto,
        configurable: true
      })
    }
  })

  function base64UrlEncode(data: string | Buffer): string {
    return Buffer.from(data)
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
  }

  function createToken(payload: Record<string, unknown>): string {
    const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    const body = base64UrlEncode(JSON.stringify(payload))
    const signature = createHmac('sha256', TEST_SECRET)
      .update(`${header}.${body}`)
      .digest()
    const signatureEncoded = base64UrlEncode(signature)
    return `${header}.${body}.${signatureEncoded}`
  }

  function createRequest(path: string, token?: string) {
    const url = `https://example.com${path}`
    const init: any = {}
    if (token) {
      init.headers = {
        cookie: `${SESSION_COOKIE_NAME}=${token}`
      }
    }
    return new NextRequest(url, init)
  }

  it('пропускает запрос с валидным токеном', async () => {
    const token = createToken({ sub: 'user-1', exp: Math.floor(Date.now() / 1000) + 60 })
    const request = createRequest('/orders', token)

    const response = await middleware(request)

    expect(response.headers.get('location')).toBeNull()
    expect(response.status).toBe(200)
  })

  it('редиректит при просроченном токене и очищает cookie', async () => {
    const token = createToken({ sub: 'user-1', exp: Math.floor(Date.now() / 1000) - 60 })
    const request = createRequest('/orders', token)

    const response = await middleware(request)

    expect(response.headers.get('location')).toBe('https://example.com/account?redirect=%2Forders')
    const cleared = response.cookies.get(SESSION_COOKIE_NAME)
    expect(cleared?.value).toBe('')
  })

  it('редиректит при отсутствии токена на защищенном маршруте', async () => {
    const request = createRequest('/orders')

    const response = await middleware(request)

    expect(response.headers.get('location')).toBe('https://example.com/account?redirect=%2Forders')
  })
})
