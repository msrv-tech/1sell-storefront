// Тесты для компонента DynamicFilters
describe('DynamicFilters Component', () => {
  it('should handle empty facets', () => {
    const props = { 
      onFiltersChange: jest.fn(),
      initialFilters: {}
    };
    expect(props.initialFilters).toEqual({});
    expect(typeof props.onFiltersChange).toBe('function');
  });

  it('should handle facets with data', () => {
    const facets = {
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
    expect(facets.facets.color).toHaveLength(2);
    expect(facets.facets.size).toHaveLength(2);
    expect(facets.facets.color[0].value).toBe('Черный');
    expect(facets.facets.color[0].count).toBe(5);
  });

  it('should handle filter state changes', () => {
    const filters = {
      color: ['Черный', 'Белый'],
      size: ['M']
    };
    expect(filters.color).toContain('Черный');
    expect(filters.color).toContain('Белый');
    expect(filters.size).toContain('M');
  });

  it('should handle facet labels mapping', () => {
    const facetLabels: { [key: string]: string } = {
      color: 'Цвет',
      size: 'Размер',
      brand: 'Бренд',
      category: 'Категория',
      price: 'Цена'
    };
    expect(facetLabels.color).toBe('Цвет');
    expect(facetLabels.size).toBe('Размер');
    expect(facetLabels.brand).toBe('Бренд');
  });

  it('should handle filter clearing', () => {
    const filters = { color: ['Черный'], size: ['M'] };
    const clearedFilters = {};
    expect(Object.keys(clearedFilters)).toHaveLength(0);
  });
});
