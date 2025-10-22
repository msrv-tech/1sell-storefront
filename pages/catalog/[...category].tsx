import Head from "next/head";
import { useRouter } from "next/router";
import Link from "next/link";
import { useMemo } from "react";
import { getCatalogCategories, Category } from "../../lib/api";
import { formatCategoryPath, getCategoryPathSegments } from "../../lib/category-utils";
import CatalogPage from "../../components/CatalogPage";
import Header from "../../components/Header";

export default function CategoryPage() {
  const router = useRouter();
  const categoryPath = Array.isArray(router.query.category) ? router.query.category.join('/') : (router.query.category || "");

  // Получаем информацию о текущей категории для breadcrumbs
  const categoryTitle = useMemo(() => {
    if (!categoryPath) return "Каталог";
    return formatCategoryPath(categoryPath);
  }, [categoryPath]);

  return (
    <>
      <Head>
        <title>{categoryTitle} — 1sell Storefront</title>
        <meta name="description" content={`Каталог товаров ${categoryTitle} с фильтрами и поиском`} />
        <link rel="canonical" href={(process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") + `/catalog/${categoryPath}`} />
        <meta property="og:title" content={`${categoryTitle} — 1sell Storefront`} />
        <meta property="og:type" content="website" />
      </Head>
      
      <Header />
      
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
            {getCategoryPathSegments(categoryPath).map((segment, index) => {
              const segmentPath = getCategoryPathSegments(categoryPath).slice(0, index + 1).join('/');
              const isLast = index === getCategoryPathSegments(categoryPath).length - 1;
              return (
                <li key={index} style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ margin: '0 8px', color: '#d1d5db' }}>/</span>
                  {isLast ? (
                    <span style={{ color: '#111827', fontWeight: 500 }}>
                      {segment.charAt(0).toUpperCase() + segment.slice(1)}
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
                      {segment.charAt(0).toUpperCase() + segment.slice(1)}
                    </Link>
                  )}
                </li>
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
    </>
  );
}