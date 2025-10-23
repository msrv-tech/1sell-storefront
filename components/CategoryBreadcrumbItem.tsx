import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getCategoryTitle } from '../lib/category-title-utils';

interface CategoryBreadcrumbItemProps {
  segment: string;
  segmentPath: string;
  isLast: boolean;
}

// Компонент для отображения элемента хлебных крошек категории
const CategoryBreadcrumbItem = ({
  segment,
  segmentPath,
  isLast,
}: CategoryBreadcrumbItemProps) => {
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
    <li style={{ display: 'flex', alignItems: 'center' }}>
      <span style={{ margin: '0 8px', color: '#d1d5db' }}>/</span>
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
          }}
          onMouseEnter={(e) => (e.target as HTMLElement).style.color = '#2563eb'}
          onMouseLeave={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
        >
          {segmentTitle}
        </Link>
      )}
    </li>
  );
};

export default CategoryBreadcrumbItem;
