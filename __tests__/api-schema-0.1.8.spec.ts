import { productSchema, offerSchema } from '../lib/api';

describe('API Schema Updates for Contract 0.1.8', () => {
  describe('ProductPublic with min_price', () => {
    it('should parse product with min_price', () => {
      const productData = {
        id: 'p-100',
        title: 'T-Shirt',
        min_price: {
          amount: 100,
          currency: 'RUB'
        }
      };

      const result = productSchema.safeParse(productData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.min_price?.amount).toBe(100);
        expect(result.data.min_price?.currency).toBe('RUB');
      }
    });

    it('should parse product without min_price', () => {
      const productData = {
        id: 'p1',
        title: 'P1',
        min_price: null
      };

      const result = productSchema.safeParse(productData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.min_price).toBeNull();
      }
    });
  });

  describe('OfferPublic with price', () => {
    it('should parse offer with price', () => {
      const offerData = {
        id: 'p-100-s',
        product_id: 'p-100',
        sku: 'p-100-s',
        updated_at: null,
        price: {
          offer_id: 'p-100-s',
          price_type: 'regular',
          amount: 100,
          currency: 'RUB',
          updated_at: null
        }
      };

      const result = offerSchema.safeParse(offerData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.price?.amount).toBe(100);
        expect(result.data.price?.currency).toBe('RUB');
        expect(result.data.price?.price_type).toBe('regular');
      }
    });

    it('should parse offer without price', () => {
      const offerData = {
        id: 'o1',
        product_id: 'p1',
        sku: 'sku1',
        updated_at: null
      };

      const result = offerSchema.safeParse(offerData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.price).toBeUndefined();
      }
    });
  });
});
