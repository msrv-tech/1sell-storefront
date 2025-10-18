import { productSchema, categorySchema, categoriesSchema } from '../lib/api';
import { z } from 'zod';

describe('API Schema Updates for primary_category_path', () => {
  describe('ProductPublic with primary_category_path', () => {
    it('should parse product with primary_category_path', () => {
      const productData = {
        id: 'p1',
        title: 'Product 1',
        category: 'Обувь',
        primary_category_path: 'apparel/men/shoes',
        min_price: { amount: 1000, currency: 'RUB' },
      };
      const result = productSchema.safeParse(productData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.primary_category_path).toBe('apparel/men/shoes');
        expect(result.data.category).toBe('Обувь');
      }
    });

    it('should parse product without primary_category_path', () => {
      const productData = {
        id: 'p2',
        title: 'Product 2',
        category: 'Одежда',
        primary_category_path: null,
      };
      const result = productSchema.safeParse(productData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.primary_category_path).toBeNull();
        expect(result.data.category).toBe('Одежда');
      }
    });

    it('should parse product with only category field', () => {
      const productData = {
        id: 'p3',
        title: 'Product 3',
        category: 'Аксессуары',
      };
      const result = productSchema.safeParse(productData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.category).toBe('Аксессуары');
        expect(result.data.primary_category_path).toBeUndefined();
      }
    });

    it('should handle complex hierarchical path', () => {
      const productData = {
        id: 'p4',
        title: 'Product 4',
        category: 'Женская одежда',
        primary_category_path: 'apparel/women/tops/blouses',
        primary_image_url: 'https://example.com/image.jpg',
        min_price: { amount: 2500, currency: 'RUB' },
      };
      const result = productSchema.safeParse(productData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.primary_category_path).toBe('apparel/women/tops/blouses');
        expect(result.data.primary_image_url).toBe('https://example.com/image.jpg');
        expect(result.data.min_price?.amount).toBe(2500);
      }
    });
  });

  describe('Category schema', () => {
    it('should parse category with all fields', () => {
      const categoryData = {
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
      };
      const result = categorySchema.safeParse(categoryData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('clothing');
        expect(result.data.code).toBe('clothing');
        expect(result.data.title).toBe('Одежда');
        expect(result.data.parent_id).toBeNull();
        expect(result.data.level).toBe(0);
      }
    });

    it('should parse category with parent', () => {
      const categoryData = {
        id: 'mens-clothing',
        code: 'mens-clothing',
        title: 'Мужская одежда',
        parent_id: 'clothing',
        level: 1,
        path: '/clothing/mens-clothing/',
      };
      const result = categorySchema.safeParse(categoryData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.parent_id).toBe('clothing');
        expect(result.data.level).toBe(1);
      }
    });

    it('should handle minimal category data', () => {
      const categoryData = {
        id: 'test',
        code: 'test',
        title: 'Test Category',
        parent_id: null,
        level: 0,
        path: '/test/',
      };
      const result = categorySchema.safeParse(categoryData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.id).toBe('test');
        expect(result.data.title).toBe('Test Category');
      }
    });
  });

  describe('Categories array schema', () => {
    it('should parse array of categories', () => {
      const categoriesData = [
        {
          id: 'clothing',
          code: 'clothing',
          title: 'Одежда',
          parent_id: null,
          level: 0,
          path: '/clothing/',
        },
        {
          id: 'mens-clothing',
          code: 'mens-clothing',
          title: 'Мужская одежда',
          parent_id: 'clothing',
          level: 1,
          path: '/clothing/mens-clothing/',
        }
      ];
      const result = categoriesSchema.safeParse(categoriesData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toHaveLength(2);
        expect(result.data[0].title).toBe('Одежда');
        expect(result.data[1].title).toBe('Мужская одежда');
      }
    });

    it('should handle empty array', () => {
      const result = categoriesSchema.safeParse([]);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toHaveLength(0);
      }
    });

    it('should reject invalid category in array', () => {
      const categoriesData = [
        {
          id: 'clothing',
          code: 'clothing',
          title: 'Одежда',
          parent_id: null,
          level: 0,
          path: '/clothing/',
        },
        {
          // Missing required fields
          id: 'invalid',
        }
      ];
      const result = categoriesSchema.safeParse(categoriesData);
      expect(result.success).toBe(false);
    });
  });

  describe('Backward compatibility', () => {
    it('should handle old product format without new fields', () => {
      const oldProductData = {
        id: 'p1',
        title: 'Old Product',
        category: 'Обувь',
        brand: 'Test Brand',
        min_price: { amount: 1000, currency: 'RUB' },
      };
      const result = productSchema.safeParse(oldProductData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.category).toBe('Обувь');
        expect(result.data.primary_category_path).toBeUndefined();
        expect(result.data.parent_category).toBeUndefined();
        expect(result.data.category_path).toBeUndefined();
      }
    });

    it('should handle mixed old and new fields', () => {
      const mixedProductData = {
        id: 'p1',
        title: 'Mixed Product',
        category: 'Одежда',
        primary_category_path: 'apparel/women',
        parent_category: 'clothing',
        category_path: ['clothing', 'women'],
        brand: 'Test Brand',
      };
      const result = productSchema.safeParse(mixedProductData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.category).toBe('Одежда');
        expect(result.data.primary_category_path).toBe('apparel/women');
        expect(result.data.parent_category).toBe('clothing');
        expect(result.data.category_path).toEqual(['clothing', 'women']);
      }
    });
  });
});
