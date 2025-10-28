import { createMocks, RequestMethod } from '../../__mocks__/node-mocks-http';
import type { NextApiRequest, NextApiResponse } from 'next';
import cartItemsHandler from '../../pages/api/cart/items';
import cartItemByIdHandler from '../../pages/api/cart/items/[offer_id]';
import fetch from 'cross-fetch';

jest.mock('cross-fetch', () => jest.fn());

describe('/api/cart/items', () => {
  const mockFetch = fetch as unknown as jest.Mock;

  beforeEach(() => {
    mockFetch.mockReset();
    process.env.CORE_API_BASE_URL = 'http://core-api.test/api/v1';
  });

  afterEach(() => {
    delete process.env.CORE_API_BASE_URL;
  });

  describe('POST /api/cart/items', () => {
    it('проксирует запрос с Idempotency-Key и возвращает ETag', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'POST' as RequestMethod,
        query: { cart_id: 'cart-123' },
        headers: {
          'idempotency-key': 'item-key-456',
        },
        body: { offer_id: 'offer-789', qty: 2, if_match: '"etag-old"' },
      });

      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map([['etag', '"etag-new"']]),
        text: async () => JSON.stringify({ id: 'cart-123', items: [{ offer_id: 'offer-789', qty: 2 }], total: 200 }),
      } as any);

      await cartItemsHandler(req, res);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://core-api.test/api/v1/cart/items?cart_id=cart-123',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'X-Idempotency-Key': 'item-key-456',
          }),
        })
      );
      expect(res.statusCode).toBe(200);
      expect((res as any)._getHeaders()['etag']).toBe('"etag-new"');
    });

    it('обрабатывает ошибку 409 (conflict)', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'POST' as RequestMethod,
        query: { cart_id: 'cart-123' },
        body: { offer_id: 'offer-789', qty: 2, if_match: '"wrong-etag"' },
      });

      mockFetch.mockResolvedValue({
        status: 409,
        headers: new Map(),
        text: async () => JSON.stringify({ error: 'conflict', message: 'ETag mismatch' }),
      } as any);

      await cartItemsHandler(req, res);

      expect(res.statusCode).toBe(409);
    });

    it('возвращает 405 для GET/DELETE', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'GET' as RequestMethod,
      });

      await cartItemsHandler(req, res);

      expect(res.statusCode).toBe(405);
      expect((res as any)._getHeaders()['allow']).toBe('POST');
    });
  });

  describe('PATCH /api/cart/items/{offer_id}', () => {
    it('проксирует PATCH запрос и возвращает ETag', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'PATCH' as RequestMethod,
        query: { offer_id: 'offer-789', cart_id: 'cart-123' },
        body: { qty: 5, if_match: '"etag-old"' },
      });

      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map([['etag', '"etag-updated"']]),
        text: async () => JSON.stringify({ id: 'cart-123', items: [{ offer_id: 'offer-789', qty: 5 }], total: 500 }),
      } as any);

      await cartItemByIdHandler(req, res);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://core-api.test/api/v1/cart/items/offer-789?cart_id=cart-123',
        expect.objectContaining({
          method: 'PATCH',
        })
      );
      expect(res.statusCode).toBe(200);
      expect((res as any)._getHeaders()['etag']).toBe('"etag-updated"');
    });

    it('обрабатывает ошибку 422 (validation)', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'PATCH' as RequestMethod,
        query: { offer_id: 'offer-789' },
        body: { qty: -1 },
      });

      mockFetch.mockResolvedValue({
        status: 422,
        headers: new Map(),
        text: async () => JSON.stringify({ error: 'validation_error', message: 'qty must be positive' }),
      } as any);

      await cartItemByIdHandler(req, res);

      expect(res.statusCode).toBe(422);
    });
  });

  describe('DELETE /api/cart/items/{offer_id}', () => {
    it('проксирует DELETE запрос и возвращает ETag', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'DELETE' as RequestMethod,
        query: { offer_id: 'offer-789', cart_id: 'cart-123' },
      });

      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map([['etag', '"etag-after-delete"']]),
        text: async () => JSON.stringify({ id: 'cart-123', items: [], total: 0 }),
      } as any);

      await cartItemByIdHandler(req, res);

      expect(mockFetch).toHaveBeenCalledWith(
        'http://core-api.test/api/v1/cart/items/offer-789?cart_id=cart-123',
        expect.objectContaining({
          method: 'DELETE',
        })
      );
      expect(res.statusCode).toBe(200);
      expect((res as any)._getHeaders()['etag']).toBe('"etag-after-delete"');
    });

    it('обрабатывает ошибку 401 (unauthorized)', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'DELETE' as RequestMethod,
        query: { offer_id: 'offer-789' },
      });

      mockFetch.mockResolvedValue({
        status: 401,
        headers: new Map(),
        text: async () => JSON.stringify({ error: 'unauthorized' }),
      } as any);

      await cartItemByIdHandler(req, res);

      expect(res.statusCode).toBe(401);
    });
  });

  describe('dev fallback', () => {
    beforeEach(() => {
      delete process.env.CORE_API_BASE_URL;
    });

    it('POST /api/cart/items работает без CORE_API', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'POST' as RequestMethod,
        query: { cart_id: 'dev-cart' },
        body: { offer_id: 'offer-1', qty: 1 },
      });

      await cartItemsHandler(req, res);

      expect(res.statusCode).toBe(201);
      expect((res as any)._getHeaders()['etag']).toBeTruthy();
    });

    it('PATCH /api/cart/items/{offer_id} работает без CORE_API', async () => {
      const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
        method: 'PATCH' as RequestMethod,
        query: { offer_id: 'offer-1' },
        body: { qty: 3 },
      });

      await cartItemByIdHandler(req, res);

      expect(res.statusCode).toBe(200);
      expect((res as any)._getHeaders()['etag']).toBeTruthy();
    });
  });
});

