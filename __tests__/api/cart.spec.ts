import { createMocks, RequestMethod } from 'node-mocks-http';
import type { NextApiRequest, NextApiResponse } from 'next';
import cartHandler from '../../pages/api/cart';
import fetch from 'cross-fetch';

jest.mock('cross-fetch', () => jest.fn());

describe('/api/cart', () => {
  const mockFetch = fetch as unknown as jest.Mock;

  beforeEach(() => {
    mockFetch.mockReset();
    process.env.CORE_API_BASE_URL = 'http://core-api.test/api/v1';
  });

  afterEach(() => {
    delete process.env.CORE_API_BASE_URL;
  });

  it('GET - проксирует запрос и возвращает ETag', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'GET' as RequestMethod,
      query: { cart_id: 'test-cart-123' },
    });

    mockFetch.mockResolvedValue({
      status: 200,
      headers: new Map([['etag', '"abc123"']]),
      text: async () => JSON.stringify({ id: 'test-cart-123', items: [], total: 0 }),
    } as any);

    await cartHandler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(res._getHeaders()['etag']).toBe('"abc123"');
    expect(JSON.parse(res._getData())).toEqual({
      id: 'test-cart-123',
      items: [],
      total: 0,
    });
  });

  it('GET - возвращает 400 если нет cart_id', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'GET' as RequestMethod,
      query: {},
    });

    await cartHandler(req, res);

    expect(res._getStatusCode()).toBe(400);
    expect(JSON.parse(res._getData())).toEqual({ error: 'cart_id required' });
  });

  it('POST - проксирует Idempotency-Key', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST' as RequestMethod,
      headers: {
        'idempotency-key': 'unique-key-123',
      },
      body: { items: [] },
    });

    mockFetch.mockResolvedValue({
      status: 201,
      headers: new Map([['etag', '"xyz789"']]),
      text: async () => JSON.stringify({ id: 'new-cart', items: [], total: 0 }),
    } as any);

    await cartHandler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core-api.test/api/v1/cart',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Idempotency-Key': 'unique-key-123',
        }),
      })
    );
    expect(res._getStatusCode()).toBe(201);
  });

  it('обрабатывает ошибку 409 (conflict)', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST' as RequestMethod,
      body: { items: [] },
    });

    mockFetch.mockResolvedValue({
      status: 409,
      headers: new Map(),
      text: async () => JSON.stringify({ error: 'conflict', message: 'ETag mismatch' }),
    } as any);

    await cartHandler(req, res);

    expect(res._getStatusCode()).toBe(409);
    expect(JSON.parse(res._getData())).toEqual({
      error: 'conflict',
      message: 'ETag mismatch',
    });
  });

  it('обрабатывает ошибку 422 (validation)', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST' as RequestMethod,
      body: { invalid: 'data' },
    });

    mockFetch.mockResolvedValue({
      status: 422,
      headers: new Map(),
      text: async () => JSON.stringify({ error: 'validation_error', details: [] }),
    } as any);

    await cartHandler(req, res);

    expect(res._getStatusCode()).toBe(422);
  });

  it('возвращает 405 для неподдерживаемых методов', async () => {
    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'DELETE' as RequestMethod,
    });

    await cartHandler(req, res);

    expect(res._getStatusCode()).toBe(405);
    expect(res._getHeaders()['allow']).toBe('GET, POST');
  });

  it('dev fallback работает без CORE_API_BASE_URL', async () => {
    delete process.env.CORE_API_BASE_URL;

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'GET' as RequestMethod,
      query: { cart_id: 'dev-cart' },
    });

    await cartHandler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(res._getHeaders()['etag']).toBeTruthy();
    expect(JSON.parse(res._getData())).toEqual({
      id: 'dev-cart',
      items: [],
      total: 0,
    });
  });
});

