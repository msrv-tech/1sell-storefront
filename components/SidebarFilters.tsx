import React, { useState, useEffect } from 'react';
import { getCatalogFacets, getCatalogCategories, Facets, FacetBucket, Category } from '../lib/api';
import CategoryTree from './CategoryTree';

interface SidebarFiltersProps {
  category?: string;
  searchQuery?: string;
  priceMin?: string;
  priceMax?: string;
  onFiltersChange: (filters: Record<string, string[]>) => void;
  onCategorySelect?: (category: Category) => void;
  initialFilters?: Record<string, string[]>;
  facets?: Facets; // Добавляем фасеты как пропс
  className?: string;
  style?: React.CSSProperties;
}

const SidebarFilters: React.FC<SidebarFiltersProps> = ({
  category,
  searchQuery,
  priceMin,
  priceMax,
  onFiltersChange,
  onCategorySelect,
  initialFilters = {},
  facets: externalFacets, // Переименовываем чтобы избежать конфликта с локальным состоянием
  className = '',
  style = {}
}) => {
  const [facets, setFacets] = useState<Facets | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Record<string, string[]>>(initialFilters);

  // Синхронизируем локальное состояние фильтров с внешними
  useEffect(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Загружаем категории
        const categoriesData = await getCatalogCategories();
        setCategories(categoriesData);

        // Если внешние фасеты переданы, используем их
        if (externalFacets) {
          setFacets(externalFacets);
        } else {
          // Иначе загружаем фасеты самостоятельно
          const params: Record<string, string> = {};
          if (category) params.category = category;
          if (searchQuery) params.q = searchQuery;
          if (priceMin) params.price_min = priceMin;
          if (priceMax) params.price_max = priceMax;
          
          // Добавляем активные фильтры как JSON строку
          if (Object.keys(filters).length > 0) {
            params.filters = JSON.stringify(filters);
          }
          
          const facetsData = await getCatalogFacets(params);
          setFacets(facetsData);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [category, searchQuery, priceMin, priceMax, filters, externalFacets]);

  const handleFilterChange = (facetName: string, valueSlug: string, checked: boolean) => {
    const newFilters = { ...filters };
    
    if (!newFilters[facetName]) {
      newFilters[facetName] = [];
    }
    
    if (checked) {
      if (!newFilters[facetName].includes(valueSlug)) {
        newFilters[facetName] = [...newFilters[facetName], valueSlug];
      }
    } else {
      newFilters[facetName] = newFilters[facetName].filter(v => v !== valueSlug);
    }
    
    // Удаляем пустые массивы
    Object.keys(newFilters).forEach(key => {
      if (newFilters[key].length === 0) {
        delete newFilters[key];
      }
    });
    
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const clearAllFilters = () => {
    setFilters({});
    onFiltersChange({});
  };

  const renderFacetFilter = (facetName: string, values: FacetBucket[]) => {
    const facetLabels: { [key: string]: string } = {
      color: 'Цвет',
      size: 'Размер',
      brand: 'Бренд',
      category: 'Категория',
      price: 'Цена',
      material: 'Материал',
      gender: 'Пол'
    };

    const label = facetLabels[facetName] || facetName;

    return (
      <div key={facetName} style={{ marginBottom: 24 }}>
        <h3 style={{ 
          fontSize: 16, 
          fontWeight: 600, 
          marginBottom: 12, 
          color: '#111827',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          {label}
          <span style={{ fontSize: 12, color: '#6b7280' }}>
            ▼
          </span>
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {values.slice(0, 10).map((facetBucket) => {
            const isChecked = filters[facetName]?.includes(facetBucket.value_slug) || false;
            const displayLabel = facetBucket.value_label_ru || facetBucket.value_slug;
            
            return (
              <label 
                key={facetBucket.value_slug}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  fontSize: 14,
                  cursor: 'pointer',
                  padding: '4px 0'
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => handleFilterChange(facetName, facetBucket.value_slug, e.target.checked)}
                  style={{ margin: 0 }}
                />
                <span style={{ flex: 1 }}>{displayLabel}</span>
                <span style={{ 
                  fontSize: 12, 
                  color: '#6b7280',
                  backgroundColor: '#f3f4f6',
                  padding: '2px 6px',
                  borderRadius: 4,
                  minWidth: 20,
                  textAlign: 'center'
                }}>
                  {facetBucket.count}
                </span>
              </label>
            );
          })}
          {values.length > 10 && (
            <div style={{ fontSize: 12, color: '#6b7280', padding: '4px 0' }}>
              +{values.length - 10} еще
            </div>
          )}
        </div>
      </div>
    );
  };

  const hasActiveFilters = Object.keys(filters).length > 0;

  if (loading) {
    return (
      <div className={`sf-sidebar-filters ${className}`} style={{ ...style }}>
        <div style={{ fontSize: 14, color: '#6b7280' }}>Загрузка фильтров...</div>
      </div>
    );
  }

  if (!facets || Object.keys(facets.facets).length === 0) {
    return (
      <div className={`sf-sidebar-filters ${className}`} style={{ ...style }}>
        <div style={{ fontSize: 14, color: '#6b7280' }}>
          {category ? `Фильтры для категории "${category}" не найдены` : 'Фильтры не найдены'}
        </div>
      </div>
    );
  }

  return (
    <div className={`sf-sidebar-filters ${className}`} style={{ ...style }}>
      {/* Дерево категорий */}
      {categories.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <CategoryTree 
            categories={categories}
            currentPath={category ? category.split('/') : []}
            onCategorySelect={onCategorySelect}
          />
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, color: '#111827' }}>
          Фильтры
        </h2>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            style={{
              fontSize: 12,
              color: '#dc2626',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            Очистить все
          </button>
        )}
      </div>
      
      {facets && Object.entries(facets.facets)
        .filter(([facetName]) => facetName !== 'category') // Исключаем категории из фасетов
        .map(([facetName, values]) => 
          renderFacetFilter(facetName, values)
        )}
    </div>
  );
};

export default SidebarFilters;
