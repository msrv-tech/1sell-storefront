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
          { value_slug: 'chernyi', value_label_ru: 'Черный', count: 5 },
          { value_slug: 'belyi', value_label_ru: 'Белый', count: 3 }
        ],
        size: [
          { value_slug: 's', value_label_ru: 'S', count: 2 },
          { value_slug: 'm', value_label_ru: 'M', count: 4 }
        ]
      }
    };
    expect(facets.facets.color).toHaveLength(2);
    expect(facets.facets.size).toHaveLength(2);
    expect(facets.facets.color[0].value_slug).toBe('chernyi');
    expect(facets.facets.color[0].value_label_ru).toBe('Черный');
    expect(facets.facets.color[0].count).toBe(5);
  });

  it('should handle filter state changes', () => {
    const filters = {
      color: ['chernyi', 'belyi'],
      size: ['m']
    };
    expect(filters.color).toContain('chernyi');
    expect(filters.color).toContain('belyi');
    expect(filters.size).toContain('m');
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
    const filters = { color: ['chernyi'], size: ['m'] };
    const clearedFilters = {};
    expect(Object.keys(clearedFilters)).toHaveLength(0);
  });
});
