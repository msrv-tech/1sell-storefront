import { useRouter } from "next/router";
import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { getCatalogCategories, Category } from "../../lib/api";
import { formatCategoryPath, getCategoryPathSegments } from "../../lib/category-utils";
import { getCategoryPathTitle, getCategoryTitle } from "../../lib/category-title-utils";
import CatalogPage from "../../components/CatalogPage";
import CatalogPageLayout from "../../components/CatalogPageLayout";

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
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => (e.target as HTMLElement).style.color = '#2563eb'}
          onMouseLeave={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
        >
          {segmentTitle}
        </Link>
      )}
    </li>
  );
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
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => (e.target as HTMLElement).style.color = '#2563eb'}
          onMouseLeave={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
        >
          {segmentTitle}
        </Link>
      )}
    </li>
  );
}

export default function CategoryPage() {
  const router = useRouter();
  const categoryPath = Array.isArray(router.query.category) ? router.query.category.join('/') : (router.query.category || "");
  const [categoryTitle, setCategoryTitle] = useState<string>("Каталог");
  const canonicalPath = categoryPath ? `/catalog/${categoryPath}` : "/catalog";

  // Получаем информацию о текущей категории для breadcrumbs
  useEffect(() => {
    if (!categoryPath) {
      setCategoryTitle("Каталог");
      return;
    }

    getCategoryPathTitle(categoryPath).then(title => {
      setCategoryTitle(title);
    }).catch(error => {
      console.warn('Failed to get category title:', error);
      setCategoryTitle(formatCategoryPath(categoryPath));
    });
  }, [categoryPath]);

  const segments = useMemo(() => getCategoryPathSegments(categoryPath), [categoryPath]);

  return (
    <CatalogPageLayout
      title={categoryTitle}
      description={`Каталог товаров ${categoryTitle} с фильтрами и поиском`}
      canonicalPath={canonicalPath}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
        {/* Breadcrumbs */}
        <nav style={{ marginBottom: 16 }}>
          <ol style={{
            display: 'flex',
            alignItems: 'center',
            listStyle: 'none',
            padding: 0,
            margin: 0,
            fontSize: 14,
            color: '#6b7280'
          }}>
            <li style={{ display: 'flex', alignItems: 'center' }}>
              <Link 
                href="/"
                style={{ 
                  textDecoration: 'none', 
                  color: '#6b7280',
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => (e.target as HTMLElement).style.color = '#2563eb'}
                onMouseLeave={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
              >
                Главная
              </Link>
            </li>
            <li style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ margin: '0 8px', color: '#d1d5db' }}>/</span>
              <Link 
                href="/catalog"
                style={{ 
                  textDecoration: 'none', 
                  color: '#6b7280',
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => (e.target as HTMLElement).style.color = '#2563eb'}
                onMouseLeave={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
              >
                Каталог
              </Link>
            </li>
            {segments.map((segment, index) => {
              const segmentPath = segments.slice(0, index + 1).join('/');
              const isLast = index === segments.length - 1;
              return (
                <CategoryBreadcrumbItem
                  key={index}
                  segment={segment}
                  segmentPath={segmentPath}
                  isLast={isLast} 
                />
              );
            })}
          </ol>
        </nav>

        <CatalogPage
          title={categoryTitle}
          category={categoryPath}
          showCategoryTree={true}
        />
      </div>
    </CatalogPageLayout>
  );
}