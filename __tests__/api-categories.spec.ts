import { getCatalogCategories } from '../lib/api';
import fetch from 'cross-fetch';

// Mock cross-fetch
jest.mock('cross-fetch', () => jest.fn());

describe('API Functions for Categories', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Сбрасываем реализацию моков fetch между тестами
    (fetch as unknown as jest.Mock).mockReset();
    // Reset environment variables
    process.env.CORE_API_BASE_URL = 'http://localhost:8080';
    process.env.NEXT_PUBLIC_CORE_API_BASE_URL = 'http://localhost:8080';
  });

  describe('getCatalogCategories', () => {
    it('should fetch categories successfully', async () => {
      const mockCategories = [
        {
          id: 'clothing',
          code: 'clothing',
          title: 'Одежда',
          description: 'Вся одежда для мужчин, женщин и детей',
          parent_id: null,
          level: 0,
          path: '/clothing/',
          sort_order: 1,
          is_active: true,
          created_at: '2025-10-17T05:10:30.248119Z',
          updated_at: '2025-10-17T05:10:30.248119Z'
        },
        {
          id: 'mens-clothing',
          code: 'mens-clothing',
          title: 'Мужская одежда',
          description: 'Одежда для мужчин',
          parent_id: 'clothing',
          level: 1,
          path: '/clothing/mens-clothing/',
          sort_order: 1,
          is_active: true,
          created_at: '2025-10-17T05:10:30.248119Z',
          updated_at: '2025-10-17T05:10:30.248119Z'
        }
      ];

      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockCategories,
      });

      const result = await getCatalogCategories();
      
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/catalog/categories'),
        expect.objectContaining({
          headers: expect.objectContaining({
            accept: 'application/json'
          })
        })
      );
      
      expect(result).toEqual(mockCategories);
      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Одежда');
      expect(result[1].title).toBe('Мужская одежда');
    });

    it('should handle API error', async () => {
      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await expect(getCatalogCategories()).rejects.toThrow('Request failed 500');
    });

    it('should handle network error', async () => {
      (fetch as unknown as jest.Mock).mockRejectedValue(new Error('Network error'));

      await expect(getCatalogCategories()).rejects.toThrow('Network error');
    });

    it('should pass query parameters', async () => {
      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => [],
      });

      await getCatalogCategories({ parent_id: 'clothing', level: 1 });
      
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('parent_id=clothing'),
        expect.any(Object)
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('level=1'),
        expect.any(Object)
      );
    });

    it('should handle invalid response format', async () => {
      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ invalid: 'data' }),
      });

      await expect(getCatalogCategories()).rejects.toThrow('Invalid Categories payload');
    });

    it('should handle empty response', async () => {
      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => [],
      });

      const result = await getCatalogCategories();
      expect(result).toEqual([]);
    });

    it('should handle categories with missing optional fields', async () => {
      const minimalCategories = [
        {
          id: 'test',
          code: 'test',
          title: 'Test Category',
          parent_id: null,
          level: 0,
          path: '/test/',
        }
      ];

      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => minimalCategories,
      });

      const result = await getCatalogCategories();
      expect(result).toEqual(minimalCategories);
      expect(result[0].description).toBeUndefined();
      expect(result[0].sort_order).toBeUndefined();
      expect(result[0].is_active).toBeUndefined();
    });
  });

  describe('API URL construction', () => {
    it('should use correct base URL in browser environment', () => {
      // Mock browser environment
      (global as any).window = (global as any).window || {};
      Object.defineProperty((global as any).window, 'location', {
        value: { origin: 'http://localhost:3000' },
        writable: true,
      });

      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => [],
      });

      getCatalogCategories();
      
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/catalog/categories'),
        expect.any(Object)
      );
    });

    it('should handle different query parameter combinations', async () => {
      (fetch as unknown as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => [],
      });

      // Test with only parent_id
      await getCatalogCategories({ parent_id: 'clothing' });
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('parent_id=clothing'),
        expect.any(Object)
      );

      // Test with only level
      await getCatalogCategories({ level: 2 });
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('level=2'),
        expect.any(Object)
      );

      // Test with both parameters
      await getCatalogCategories({ parent_id: 'clothing', level: 1 });
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('parent_id=clothing'),
        expect.any(Object)
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('level=1'),
        expect.any(Object)
      );
    });
  });
});
