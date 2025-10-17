// Тесты для API фасетов
import { getCatalogFacets, facetsSchema, facetValueSchema } from '../lib/api';

describe('Facets API', () => {
  it('should parse facet value correctly', () => {
    const facetValue = { value: 'Черный', count: 5 };
    const result = facetValueSchema.safeParse(facetValue);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.value).toBe('Черный');
      expect(result.data.count).toBe(5);
    }
  });

  it('should parse facets object correctly', () => {
    const facetsData = {
      facets: {
        color: [
          { value: 'Черный', count: 5 },
          { value: 'Белый', count: 3 }
        ],
        size: [
          { value: 'S', count: 2 },
          { value: 'M', count: 4 }
        ]
      }
    };
    const result = facetsSchema.safeParse(facetsData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.facets.color).toHaveLength(2);
      expect(result.data.facets.size).toHaveLength(2);
      expect(result.data.facets.color[0].value).toBe('Черный');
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

  it('should handle invalid facet value', () => {
    const invalidFacet = { value: 'Черный' }; // missing count
    const result = facetValueSchema.safeParse(invalidFacet);
    expect(result.success).toBe(false);
  });
});
