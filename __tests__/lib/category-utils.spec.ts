import {
  formatCategoryPath,
  getCategoryPathSegments,
  getLastCategorySegment,
  getParentCategoryPath,
  isProductInCategory,
  getProductCategoryDisplay
} from '../../lib/category-utils';
import type { Product } from '../../lib/api';

describe('category-utils', () => {
  describe('formatCategoryPath', () => {
    it('should format simple path correctly', () => {
      expect(formatCategoryPath('apparel')).toBe('Apparel');
    });

    it('should format hierarchical path correctly', () => {
      expect(formatCategoryPath('apparel/men/shirts')).toBe('Apparel / Men / Shirts');
    });

    it('should handle empty path', () => {
      expect(formatCategoryPath('')).toBe('');
    });

    it('should handle null/undefined path', () => {
      expect(formatCategoryPath(null)).toBe('');
      expect(formatCategoryPath(undefined)).toBe('');
    });

    it('should handle path with extra slashes', () => {
      expect(formatCategoryPath('/apparel/men/')).toBe('Apparel / Men');
    });

    it('should handle single character segments', () => {
      expect(formatCategoryPath('a/b/c')).toBe('A / B / C');
    });
  });

  describe('getCategoryPathSegments', () => {
    it('should split path into segments', () => {
      expect(getCategoryPathSegments('apparel/men/shirts')).toEqual(['apparel', 'men', 'shirts']);
    });

    it('should handle empty path', () => {
      expect(getCategoryPathSegments('')).toEqual([]);
    });

    it('should handle null/undefined path', () => {
      expect(getCategoryPathSegments(null)).toEqual([]);
      expect(getCategoryPathSegments(undefined)).toEqual([]);
    });

    it('should filter out empty segments', () => {
      expect(getCategoryPathSegments('apparel//men/')).toEqual(['apparel', 'men']);
    });
  });

  describe('getLastCategorySegment', () => {
    it('should return last segment', () => {
      expect(getLastCategorySegment('apparel/men/shirts')).toBe('shirts');
    });

    it('should return single segment', () => {
      expect(getLastCategorySegment('apparel')).toBe('apparel');
    });

    it('should return empty string for empty path', () => {
      expect(getLastCategorySegment('')).toBe('');
    });

    it('should return empty string for null/undefined', () => {
      expect(getLastCategorySegment(null)).toBe('');
      expect(getLastCategorySegment(undefined)).toBe('');
    });
  });

  describe('getParentCategoryPath', () => {
    it('should return parent path', () => {
      expect(getParentCategoryPath('apparel/men/shirts')).toBe('apparel/men');
    });

    it('should return empty string for single segment', () => {
      expect(getParentCategoryPath('apparel')).toBe('');
    });

    it('should return empty string for empty path', () => {
      expect(getParentCategoryPath('')).toBe('');
    });

    it('should return empty string for null/undefined', () => {
      expect(getParentCategoryPath(null)).toBe('');
      expect(getParentCategoryPath(undefined)).toBe('');
    });
  });

  describe('isProductInCategory', () => {
    const mockProduct: Product = {
      id: '1',
      title: 'Test Product',
      category: 'Обувь',
      primary_category_path: 'apparel/men/shoes'
    };

    it('should return true for matching primary_category_path', () => {
      expect(isProductInCategory(mockProduct, 'apparel')).toBe(true);
      expect(isProductInCategory(mockProduct, 'men')).toBe(true);
      expect(isProductInCategory(mockProduct, 'shoes')).toBe(true);
    });

    it('should return false for non-matching primary_category_path', () => {
      expect(isProductInCategory(mockProduct, 'women')).toBe(false);
      expect(isProductInCategory(mockProduct, 'clothing')).toBe(false);
    });

    it('should fallback to category field', () => {
      const productWithoutPath: Product = {
        id: '2',
        title: 'Test Product 2',
        category: 'Обувь'
      };
      
      expect(isProductInCategory(productWithoutPath, 'Обувь')).toBe(true);
      expect(isProductInCategory(productWithoutPath, 'Одежда')).toBe(false);
    });

    it('should handle product without category data', () => {
      const productWithoutCategory: Product = {
        id: '3',
        title: 'Test Product 3'
      };
      
      expect(isProductInCategory(productWithoutCategory, 'any')).toBe(false);
    });
  });

  describe('getProductCategoryDisplay', () => {
    it('should return formatted primary_category_path', () => {
      const product: Product = {
        id: '1',
        title: 'Test Product',
        primary_category_path: 'apparel/men/shirts'
      };
      
      expect(getProductCategoryDisplay(product)).toBe('Apparel / Men / Shirts');
    });

    it('should fallback to category field', () => {
      const product: Product = {
        id: '2',
        title: 'Test Product 2',
        category: 'Обувь'
      };
      
      expect(getProductCategoryDisplay(product)).toBe('Обувь');
    });

    it('should return empty string for product without category data', () => {
      const product: Product = {
        id: '3',
        title: 'Test Product 3'
      };
      
      expect(getProductCategoryDisplay(product)).toBe('');
    });

    it('should prioritize primary_category_path over category', () => {
      const product: Product = {
        id: '4',
        title: 'Test Product 4',
        category: 'Обувь',
        primary_category_path: 'apparel/men/shoes'
      };
      
      expect(getProductCategoryDisplay(product)).toBe('Apparel / Men / Shoes');
    });
  });
});
