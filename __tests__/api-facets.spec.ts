// Тесты для API фасетов
import { getCatalogFacets, facetsSchema, facetBucketSchema } from '../lib/api';

describe('Facets API', () => {
  it('should parse facet bucket correctly', () => {
    const facetBucket = { value_slug: 'chernyi', value_label_ru: 'Черный', count: 5 };
    const result = facetBucketSchema.safeParse(facetBucket);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.value_slug).toBe('chernyi');
      expect(result.data.value_label_ru).toBe('Черный');
      expect(result.data.count).toBe(5);
    }
  });

  it('should parse facets object correctly', () => {
    const facetsData = {
      facets: {
        color: [
          { value_slug: 'chernyi', value_label_ru: 'Черный', count: 5 },
          { value_slug: 'belyi', value_label_ru: 'Белый', count: 3 }
        ],
        size: [
          { value_slug: 's', value_label_ru: 'S', count: 2 },
          { value_slug: 'm', value_label_ru: 'M', count: 4 }
        ]
      }
    };
    const result = facetsSchema.safeParse(facetsData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.facets.color).toHaveLength(2);
      expect(result.data.facets.size).toHaveLength(2);
      expect(result.data.facets.color[0].value_slug).toBe('chernyi');
      expect(result.data.facets.color[0].value_label_ru).toBe('Черный');
    }
  });

  it('should handle empty facets', () => {
    const emptyFacets = { facets: {} };
    const result = facetsSchema.safeParse(emptyFacets);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(Object.keys(result.data.facets)).toHaveLength(0);
    }
  });

  it('should handle invalid facet bucket', () => {
    const invalidFacet = { value_slug: 'chernyi' }; // missing count
    const result = facetBucketSchema.safeParse(invalidFacet);
    expect(result.success).toBe(false);
  });
});
