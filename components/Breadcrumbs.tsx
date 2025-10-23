import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Product } from '../lib/api';
import { getCategoryPathSegments } from '../lib/category-utils';
import { getCategoryTitle } from '../lib/category-title-utils';

interface BreadcrumbsProps {
  product: Product;
  className?: string;
  style?: React.CSSProperties;
}

// Компонент для отображения элемента хлебных крошек категории
function CategoryBreadcrumbItem({ segment, segmentPath, isLast }: { 
  segment: string; 
  segmentPath: string; 
  isLast: boolean; 
}) {
  const [segmentTitle, setSegmentTitle] = useState<string>(segment.charAt(0).toUpperCase() + segment.slice(1));

  useEffect(() => {
    getCategoryTitle(segment).then(title => {
      setSegmentTitle(title);
    }).catch(error => {
      console.warn(`Failed to get category title for ${segment}:`, error);
      setSegmentTitle(segment.charAt(0).toUpperCase() + segment.slice(1));
    });
  }, [segment]);

  return (
    <>
      <li style={{ color: '#d1d5db' }}>/</li>
      <li>
        {isLast ? (
          <span style={{ color: '#111827', fontWeight: 500 }}>
            {segmentTitle}
          </span>
        ) : (
          <Link
            href={`/catalog/${segmentPath}`}
            style={{
              textDecoration: 'none',
              color: '#6b7280',
              transition: 'color 0.2s',
              padding: '4px 0'
            }}
          >
            {segmentTitle}
          </Link>
        )}
      </li>
    </>
  );
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ 
  product, 
  className = '', 
  style = {} 
}) => {
  // Получаем сегменты пути категории для ссылок
  const categorySegments = product.category_path && product.category_path.length > 0 
    ? product.category_path 
    : getCategoryPathSegments(product.primary_category_path);
  
  // Если нет пути категории, показываем только основные ссылки
  if (categorySegments.length === 0) {
    return (
      <nav className={className} style={style}>
        <ol style={{
          display: 'flex',
          alignItems: 'center',
          listStyle: 'none',
          padding: 0,
          margin: 0,
          fontSize: 14,
          color: '#6b7280',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <li>
            <Link
              href="/"
              style={{
                textDecoration: 'none',
                color: '#6b7280',
                transition: 'color 0.2s',
                padding: '4px 0'
              }}
            >
              Главная
            </Link>
          </li>
          <li style={{ color: '#d1d5db' }}>/</li>
          <li>
            <Link
              href="/catalog"
              style={{
                textDecoration: 'none',
                color: '#6b7280',
                transition: 'color 0.2s',
                padding: '4px 0'
              }}
            >
              Каталог
            </Link>
          </li>
          <li style={{ color: '#d1d5db' }}>/</li>
          <li style={{ color: '#111827', fontWeight: 500 }}>
            {product.title}
          </li>
        </ol>
      </nav>
    );
  }


  return (
    <nav className={className} style={style}>
      <ol style={{
        display: 'flex',
        alignItems: 'center',
        listStyle: 'none',
        padding: 0,
        margin: 0,
        fontSize: 14,
        color: '#6b7280',
        flexWrap: 'wrap',
        gap: '8px'
      }}>
        <li>
          <Link
            href="/"
            style={{
              textDecoration: 'none',
              color: '#6b7280',
              transition: 'color 0.2s',
              padding: '4px 0'
            }}
          >
            Главная
          </Link>
        </li>
        <li style={{ color: '#d1d5db' }}>/</li>
        <li>
          <Link
            href="/catalog"
            style={{
              textDecoration: 'none',
              color: '#6b7280',
              transition: 'color 0.2s',
              padding: '4px 0'
            }}
          >
            Каталог
          </Link>
        </li>
        {/* Отображаем полный путь категории */}
        {categorySegments.map((segment, index) => {
          const segmentPath = categorySegments.slice(0, index + 1).join('/');
          // Все категории кликабельны, так как последним элементом является название товара
          const isLast = false;
          return (
            <CategoryBreadcrumbItem 
              key={index} 
              segment={segment} 
              segmentPath={segmentPath} 
              isLast={isLast} 
            />
          );
        })}
        
        <li style={{ color: '#d1d5db' }}>/</li>
        <li style={{ color: '#111827', fontWeight: 500 }}>
          {product.title}
        </li>
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
