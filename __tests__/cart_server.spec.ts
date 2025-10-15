import { 
  serverCartSyncItem, 
  serverCartDeleteItem, 
  serverCartLoad,
  applyPromo,
  CartError 
} from '../lib/cart_server';
import fetch from 'cross-fetch';

jest.mock('cross-fetch', () => jest.fn());

describe('cart_server with ETag/If-Match', () => {
  const mockFetch = fetch as unknown as jest.Mock;
  const mockLocalStorage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  };

  beforeEach(() => {
    mockFetch.mockReset();
    mockLocalStorage.getItem.mockReset();
    mockLocalStorage.setItem.mockReset();
    mockLocalStorage.removeItem.mockReset();
    
    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      writable: true,
    });
    
    mockLocalStorage.getItem.mockImplementation((key: string) => {
      if (key === 'sf_cart_id') return 'test-cart-123';
      if (key === 'sf_cart_etag') return '"etag-v1"';
      return null;
    });
  });

  describe('serverCartSyncItem', () => {
    it('отправляет if_match с текущим ETag', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Map([['etag', '"etag-v2"']]),
        json: async () => ({ id: 'test-cart-123', items: [], total: 0 }),
      } as any);

      await serverCartSyncItem({ productId: 'prod-1', qty: 2 });

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(callBody.if_match).toBe('"etag-v1"');
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('sf_cart_etag', '"etag-v2"');
    });

    it('бросает CartError при 409 (conflict)', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ error: 'conflict', message: 'ETag mismatch' }),
      } as any);

      await expect(serverCartSyncItem({ productId: 'prod-1', qty: 2 }))
        .rejects
        .toThrow(CartError);
      
      try {
        await serverCartSyncItem({ productId: 'prod-1', qty: 2 });
      } catch (e) {
        expect(e).toBeInstanceOf(CartError);
        expect((e as CartError).code).toBe('conflict');
        expect((e as CartError).status).toBe(409);
      }
    });

    it('бросает CartError при 422 (validation)', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => ({ error: 'validation_error', message: 'qty must be positive' }),
      } as any);

      await expect(serverCartSyncItem({ productId: 'prod-1', qty: -1 }))
        .rejects
        .toThrow(CartError);
    });

    it('бросает CartError при 401 (unauthorized)', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ error: 'unauthorized' }),
      } as any);

      await expect(serverCartSyncItem({ productId: 'prod-1', qty: 1 }))
        .rejects
        .toThrow(CartError);

      try {
        await serverCartSyncItem({ productId: 'prod-1', qty: 1 });
      } catch (e) {
        expect((e as CartError).code).toBe('unauthorized');
      }
    });
  });

  describe('serverCartDeleteItem', () => {
    it('использует новый endpoint с path параметром', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Map([['etag', '"etag-after-delete"']]),
        json: async () => ({ id: 'test-cart-123', items: [], total: 0 }),
      } as any);

      await serverCartDeleteItem('prod-1');

      expect(mockFetch).toHaveBeenCalledWith(
        '/api/cart/items/prod-1?cart_id=test-cart-123',
        expect.objectContaining({ method: 'DELETE' })
      );
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('sf_cart_etag', '"etag-after-delete"');
    });

    it('бросает CartError при 403 (forbidden)', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ error: 'forbidden' }),
      } as any);

      await expect(serverCartDeleteItem('prod-1'))
        .rejects
        .toThrow(CartError);
    });
  });

  describe('serverCartLoad', () => {
    it('сохраняет ETag при загрузке', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Map([['etag', '"etag-loaded"']]),
        json: async () => ({ id: 'test-cart-123', items: [], total: 0 }),
      } as any);

      await serverCartLoad();

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('sf_cart_etag', '"etag-loaded"');
    });

    it('возвращает null при 404', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: 'not_found' }),
      } as any);

      const result = await serverCartLoad();
      expect(result).toBeNull();
    });
  });

  describe('applyPromo', () => {
    it('передает if_match в теле запроса', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Map([['etag', '"etag-after-promo"']]),
        json: async () => ({ code: 'SALE10', discount: 10 }),
      } as any);

      await applyPromo('SALE10');

      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(callBody.if_match).toBe('"etag-v1"');
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('sf_cart_etag', '"etag-after-promo"');
    });

    it('бросает CartError при неудаче', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => ({ error: 'invalid_code' }),
      } as any);

      await expect(applyPromo('INVALID'))
        .rejects
        .toThrow(CartError);
    });
  });
});

