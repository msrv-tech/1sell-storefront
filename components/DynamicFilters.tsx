import React, { useState, useEffect } from 'react';
import { Facets, FacetBucket } from '../lib/api';
import { getCatalogFacets } from '../lib/api';

type FilterValue = string | number | boolean;

type FilterState = {
  [key: string]: FilterValue[];
};

type DynamicFiltersProps = {
  onFiltersChange: (filters: FilterState) => void;
  initialFilters?: FilterState;
  className?: string;
};

const DynamicFilters: React.FC<DynamicFiltersProps> = ({ 
  onFiltersChange, 
  initialFilters = {},
  className = ''
}) => {
  const [facets, setFacets] = useState<Facets | null>(null);
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFacets = async () => {
      try {
        // Используем fetch напрямую для клиентской загрузки
        const response = await fetch('/api/catalog/facets');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const facetsData = await response.json();
        setFacets(facetsData);
      } catch (error) {
        console.error('Failed to load facets:', error);
      } finally {
        setLoading(false);
      }
    };

    loadFacets();
  }, []);

  const handleFilterChange = (facetName: string, valueSlug: string, checked: boolean) => {
    const newFilters = { ...filters };
    
    if (!newFilters[facetName]) {
      newFilters[facetName] = [];
    }
    
    if (checked) {
      newFilters[facetName] = [...(newFilters[facetName] as string[]), valueSlug];
    } else {
      newFilters[facetName] = (newFilters[facetName] as string[]).filter(v => v !== valueSlug);
    }
    
    // Удаляем пустые фильтры
    if (newFilters[facetName].length === 0) {
      delete newFilters[facetName];
    }
    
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
      price: 'Цена'
    };

    const label = facetLabels[facetName] || facetName;

    return (
      <div key={facetName} className="sf-filter-group" style={{ marginBottom: 8 }}>
        <h4 style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#374151' }}>
          {label}
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 120, overflowY: 'auto' }}>
          {values.slice(0, 8).map((facetBucket) => {
            const isChecked = filters[facetName]?.includes(facetBucket.value_slug) || false;
            const displayLabel = facetBucket.value_label_ru || facetBucket.value_slug;
            
            return (
              <label 
                key={facetBucket.value_slug}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 6, 
                  fontSize: 12,
                  cursor: 'pointer',
                  padding: '2px 0'
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => handleFilterChange(facetName, facetBucket.value_slug, e.target.checked)}
                  style={{ margin: 0, transform: 'scale(0.8)' }}
                />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {displayLabel}
                </span>
                <span style={{ 
                  fontSize: 10, 
                  color: '#6b7280',
                  backgroundColor: '#f3f4f6',
                  padding: '1px 4px',
                  borderRadius: 3,
                  minWidth: 16,
                  textAlign: 'center'
                }}>
                  {facetBucket.count}
                </span>
              </label>
            );
          })}
          {values.length > 8 && (
            <div style={{ fontSize: 10, color: '#6b7280', padding: '2px 0' }}>
              +{values.length - 8} еще
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className={`sf-filters ${className}`} style={{ padding: 16 }}>
        <div style={{ fontSize: 14, color: '#6b7280' }}>Загрузка фильтров...</div>
      </div>
    );
  }

  if (!facets || Object.keys(facets.facets).length === 0) {
    return (
      <div className={`sf-filters ${className}`} style={{ padding: 16 }}>
        <div style={{ fontSize: 14, color: '#6b7280' }}>Фильтры недоступны</div>
      </div>
    );
  }

  const hasActiveFilters = Object.keys(filters).length > 0;

  return (
    <div className={`sf-filters ${className}`} style={{ padding: 12, backgroundColor: '#f9fafb', borderRadius: 8, marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0, color: '#111827' }}>
          Фильтры
        </h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            style={{
              fontSize: 11,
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
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        {Object.entries(facets.facets).map(([facetName, values]) => 
          renderFacetFilter(facetName, values)
        )}
      </div>
    </div>
  );
};

export default DynamicFilters;
