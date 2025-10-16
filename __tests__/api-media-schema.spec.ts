// Тесты для обновленной схемы Product с медиа-полями
import { productSchema } from '../lib/api';

describe('Product Schema with Media Fields', () => {
  it('should parse product with primary_image_url', () => {
    const productData = {
      id: 'p1',
      title: 'Product 1',
      primary_image_url: 'http://example.com/image.jpg',
      images: ['http://example.com/image.jpg', 'http://example.com/image2.jpg']
    };
    const result = productSchema.safeParse(productData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.primary_image_url).toBe('http://example.com/image.jpg');
      expect(result.data.images).toHaveLength(2);
    }
  });

  it('should parse product with only images array', () => {
    const productData = {
      id: 'p2',
      title: 'Product 2',
      images: ['http://example.com/image.jpg']
    };
    const result = productSchema.safeParse(productData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.primary_image_url).toBeUndefined();
      expect(result.data.images).toHaveLength(1);
    }
  });

  it('should parse product without media', () => {
    const productData = {
      id: 'p3',
      title: 'Product 3',
      primary_image_url: null,
      images: []
    };
    const result = productSchema.safeParse(productData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.primary_image_url).toBeNull();
      expect(result.data.images).toEqual([]);
    }
  });

  it('should handle missing media fields', () => {
    const productData = {
      id: 'p4',
      title: 'Product 4'
    };
    const result = productSchema.safeParse(productData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.primary_image_url).toBeUndefined();
      expect(result.data.images).toBeUndefined();
    }
  });
});
