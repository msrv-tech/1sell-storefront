import { createMocks, RequestMethod } from '../../__mocks__/node-mocks-http'
import type { NextApiRequest, NextApiResponse } from 'next'
import handler from '../../pages/api/orders/[id]/cancel'

describe('/api/orders/[id]/cancel', () => {
  const originalFetch = global.fetch
  const mockFetch = jest.fn()

  beforeEach(() => {
    mockFetch.mockReset()
    ;(global as any).fetch = mockFetch
    process.env.CORE_API_BASE_URL = 'http://core-api.test/api/v1/'
  })

  afterEach(() => {
    if (originalFetch) {
      global.fetch = originalFetch
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (global as any).fetch
    }
    delete process.env.CORE_API_BASE_URL
  })

  it('успешно проксирует отмену заказа', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST' as RequestMethod,
      query: { id: 'order-42' },
    })

    mockFetch.mockResolvedValue({
      status: 200,
      headers: new Map([['content-type', 'application/json']]),
      text: async () => JSON.stringify({ id: 'order-42', status: 'cancelled' }),
    })

    await handler(req, res)

    expect(mockFetch).toHaveBeenCalledWith('http://core-api.test/api/v1/orders/order-42/cancel', {
      method: 'POST',
      headers: { accept: 'application/json' },
      body: undefined,
    })
    expect(res.statusCode).toBe(200)
    expect(JSON.parse((res as any)._getData())).toEqual({ id: 'order-42', status: 'cancelled' })
  })

  it('проксирует ошибку Core API', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST' as RequestMethod,
      query: { id: 'order-42' },
    })

    mockFetch.mockResolvedValue({
      status: 409,
      headers: new Map([['content-type', 'application/json']]),
      text: async () => JSON.stringify({ error: 'order_cannot_be_cancelled' }),
    })

    await handler(req, res)

    expect(res.statusCode).toBe(409)
    expect(JSON.parse((res as any)._getData())).toEqual({ error: 'order_cannot_be_cancelled' })
  })
})
