import { formatCategoryPath, getProductCategoryDisplay } from '../../lib/category-utils';
import type { Product } from '../../lib/api';

describe('Category Integration Tests', () => {
  describe('formatCategoryPath integration', () => {
    it('should format real-world category paths', () => {
      expect(formatCategoryPath('apparel/men/shirts')).toBe('Apparel / Men / Shirts');
      expect(formatCategoryPath('shoes/women/heels')).toBe('Shoes / Women / Heels');
      expect(formatCategoryPath('accessories/watches')).toBe('Accessories / Watches');
    });

    it('should handle empty and null paths gracefully', () => {
      expect(formatCategoryPath('')).toBe('');
      expect(formatCategoryPath(null)).toBe('');
      expect(formatCategoryPath(undefined)).toBe('');
    });
  });

  describe('getProductCategoryDisplay integration', () => {
    it('should display hierarchical paths when available', () => {
      const productWithPath: Product = {
        id: '1',
        title: 'Test Product',
        primary_category_path: 'apparel/men/shirts',
        category: 'Рубашки'
      };

      expect(getProductCategoryDisplay(productWithPath)).toBe('Apparel / Men / Shirts');
    });

    it('should fallback to category when path is not available', () => {
      const productWithoutPath: Product = {
        id: '2',
        title: 'Test Product 2',
        category: 'Обувь'
      };

      expect(getProductCategoryDisplay(productWithoutPath)).toBe('Обувь');
    });

    it('should handle products without category data', () => {
      const productWithoutCategory: Product = {
        id: '3',
        title: 'Test Product 3'
      };

      expect(getProductCategoryDisplay(productWithoutCategory)).toBe('');
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle complex product data', () => {
      const complexProduct: Product = {
        id: 'complex-1',
        title: 'Классические джинсы мужские',
        brand: 'DenimCo',
        category: 'Мужская одежда',
        primary_category_path: 'apparel/men/bottoms/jeans',
        min_price: { amount: 2999, currency: 'RUB' },
        primary_image_url: 'https://example.com/jeans.jpg',
        attributes: {
          size: 'L',
          color: 'Синий',
          material: 'Деним'
        }
      };

      expect(getProductCategoryDisplay(complexProduct)).toBe('Apparel / Men / Bottoms / Jeans');
    });

    it('should handle mixed category data', () => {
      const mixedProduct: Product = {
        id: 'mixed-1',
        title: 'Туфли на каблуке',
        category: 'Обувь',
        primary_category_path: null,
        min_price: { amount: 3899, currency: 'RUB' }
      };

      expect(getProductCategoryDisplay(mixedProduct)).toBe('Обувь');
    });
  });
});
