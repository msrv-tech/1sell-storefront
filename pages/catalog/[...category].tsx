import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { useCart } from "../../lib/cart_context";
import { useToast } from "../../lib/toast";
import { useI18n } from "../../lib/i18n";
import { listCatalogProducts, getCatalogCategories, getCatalogFacets, Product, Category, Facets } from "../../lib/api";
import { formatCategoryPath, getCategoryPathSegments } from "../../lib/category-utils";
import CatalogGrid from "../../components/CatalogGrid";
import SidebarFilters from "../../components/SidebarFilters";
import ActiveFilters from "../../components/ActiveFilters";
import Header from "../../components/Header";

const fetcher = async (key: string) => {
  const url = new URL(key);
  const params: any = {
    category: url.searchParams.get("category") || undefined,
    q: url.searchParams.get("q") || undefined,
    page: parseInt(url.searchParams.get("page") || "1", 10) || 1,
    pageSize: parseInt(url.searchParams.get("pageSize") || "12", 10) || 12,
    sort: url.searchParams.get('sort') || undefined,
    price_min: url.searchParams.get('price_min') || undefined,
    price_max: url.searchParams.get('price_max') || undefined,
  };

  // Добавляем динамические фильтры из URL
  const filtersParam = url.searchParams.get('filters');
  if (filtersParam) {
    try {
      const filters = JSON.parse(filtersParam);
      Object.assign(params, filters);
    } catch (e) {
      console.warn('Failed to parse filters from URL:', e);
    }
  }

  return await listCatalogProducts(params);
};

export default function CategoryPage() {
  const router = useRouter();
  const categoryPath = Array.isArray(router.query.category) ? router.query.category.join('/') : (router.query.category || "");
  
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [sort, setSort] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string[]>>({});

  // Загружаем информацию о категории
  const { data: categories } = useSWR<Category[]>("categories", async () => {
    const data = await getCatalogCategories();
    return data;
  });

  // Загружаем фасеты для отображения labels в активных фильтрах
  const { data: facets } = useSWR<Facets>("facets", async () => {
    const params: any = {};
    if (categoryPath) params.category = categoryPath;
    if (q) params.q = q;
    if (priceMin) params.price_min = priceMin;
    if (priceMax) params.price_max = priceMax;
    
    // Добавляем активные фильтры в параметры
    Object.entries(dynamicFilters).forEach(([key, values]) => {
      if (values.length > 0) {
        params[key] = values.join(',');
      }
    });
    
    return await getCatalogFacets(params);
  });

  const currentCategory = useMemo(() => {
    if (!categories) return undefined;
    
    // Если categoryPath содержит "/", это иерархический путь
    if (categoryPath.includes('/')) {
      const pathSegments = categoryPath.split('/');
      const lastSegment = pathSegments[pathSegments.length - 1];
      return categories.find(cat => cat.code === lastSegment);
    }
    
    // Обычный поиск по коду
    return categories.find(cat => cat.code === categoryPath);
  }, [categories, categoryPath]);

  // Breadcrumbs для навигации по категориям
  const breadcrumbs = useMemo(() => {
    if (!categories || !categoryPath) return [];
    
    const pathSegments = getCategoryPathSegments(categoryPath);
    const breadcrumbItems = [];
    
    // Добавляем ссылку на главную
    breadcrumbItems.push({
      label: 'Главная',
      href: '/',
      isActive: false
    });
    
    // Добавляем ссылку на каталог
    breadcrumbItems.push({
      label: 'Каталог',
      href: '/catalog',
      isActive: false
    });
    
    // Строим breadcrumbs для иерархического пути
    let currentPath = '';
    pathSegments.forEach((segment, index) => {
      currentPath += (currentPath ? '/' : '') + segment;
      const category = categories.find(cat => cat.code === segment);
      
      breadcrumbItems.push({
        label: category?.title || segment,
        href: `/catalog/${currentPath}`,
        isActive: index === pathSegments.length - 1
      });
    });
    
    return breadcrumbItems;
  }, [categories, categoryPath]);

  // Sync state with URL params
  useEffect(() => {
    const usp = new URLSearchParams(window.location.search);
    const qp = usp.get("q") || "";
    const p = parseInt(usp.get("page") || "1", 10) || 1;
    const ps = parseInt(usp.get("pageSize") || "12", 10) || 12;
    const srt = usp.get('sort') || '';
    const pmin = usp.get('price_min') || '';
    const pmax = usp.get('price_max') || '';
    
    // Загружаем динамические фильтры из URL
    const filtersParam = usp.get('filters');
    let filters = {};
    if (filtersParam) {
      try {
        filters = JSON.parse(filtersParam);
      } catch (e) {
        console.warn('Failed to parse filters from URL:', e);
      }
    }
    
    setQ(qp);
    setPage(p);
    setPageSize(ps);
    setSort(srt);
    setPriceMin(pmin);
    setPriceMax(pmax);
    setDynamicFilters(filters);
  }, [router.asPath]);
  
  const key = useMemo(() => {
    const url = new URL("/catalog", "http://local");
    if (categoryPath) url.searchParams.set("category", categoryPath);
    if (q) url.searchParams.set("q", q);
    url.searchParams.set("page", String(page));
    url.searchParams.set("pageSize", String(pageSize));
    if (sort) url.searchParams.set('sort', sort);
    if (priceMin) url.searchParams.set('price_min', priceMin);
    if (priceMax) url.searchParams.set('price_max', priceMax);
    
    // Добавляем динамические фильтры в URL
    if (Object.keys(dynamicFilters).length > 0) {
      url.searchParams.set('filters', JSON.stringify(dynamicFilters));
    }
    
    return url.toString();
  }, [categoryPath, q, page, pageSize, sort, priceMin, priceMax, dynamicFilters]);

  const { data, error, isLoading } = useSWR<Product[]>(key, fetcher);
  const { show } = useToast();
  useEffect(() => {
    if (error) {
      show({ type: "error", text: "Ошибка загрузки каталога" });
    }
  }, [error, show]);

  // Обработчик для динамических фильтров
  const handleDynamicFiltersChange = (filters: Record<string, string[]>) => {
    setDynamicFilters(filters);
    setPage(1); // Сбрасываем на первую страницу при изменении фильтров
  };

  // Обработчик для удаления одного фильтра
  const handleRemoveFilter = (facetName: string, valueSlug: string) => {
    const newFilters = { ...dynamicFilters };
    if (newFilters[facetName]) {
      newFilters[facetName] = newFilters[facetName].filter(v => v !== valueSlug);
      if (newFilters[facetName].length === 0) {
        delete newFilters[facetName];
      }
    }
    setDynamicFilters(newFilters);
    setPage(1);
  };

  // Обработчик для очистки всех фильтров
  const handleClearAllFilters = () => {
    setDynamicFilters({});
    setPage(1);
  };

  // Обработчик для выбора категории
  const handleCategorySelect = (category: Category) => {
    // Если это подкатегория, формируем иерархический путь
    if (category.parent_id) {
      const parentCategory = categories?.find(cat => cat.id === category.parent_id);
      if (parentCategory) {
        router.push(`/catalog/${parentCategory.code}/${category.code}`);
        return;
      }
    }
    
    // Обычная категория
    router.push(`/catalog/${category.code}`);
  };

  const items = data || [];
  const { add } = useCart();
  const { t } = useI18n();

  // Фильтрация полностью происходит на сервере через Core API
  const filteredItems = items;

  const totalPages = Math.ceil(filteredItems.length / pageSize);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const pageItems = filteredItems.slice(start, end);

  // Функция добавления в корзину
  const addToCart = (product: Product) => {
    add({
      productId: product.id || product.external_id || '',
      title: product.title,
      price: product.min_price?.amount
    });
    show({ type: "success", text: `${product.title} добавлен в корзину` });
  };

  function applyFilters() {
    const usp = new URLSearchParams();
    if (q) usp.set("q", q);
    usp.set("page", String(page));
    usp.set("pageSize", String(pageSize));
    if (sort) usp.set('sort', sort);
    if (priceMin) usp.set('price_min', priceMin);
    if (priceMax) usp.set('price_max', priceMax);
    
    // Добавляем динамические фильтры в URL
    if (Object.keys(dynamicFilters).length > 0) {
      usp.set('filters', JSON.stringify(dynamicFilters));
    }
    
    const next = `/catalog/${categoryPath}?${usp.toString()}`;
    window.history.replaceState(null, "", next);
  }

  useEffect(() => { applyFilters(); }, [q, page, pageSize, sort, priceMin, priceMax, dynamicFilters, categoryPath]);

  // Если categoryPath пустой, показываем главную страницу каталога
  if (!categoryPath) {
    return (
      <>
        <Head>
          <title>Каталог — 1sell Storefront</title>
          <meta name="description" content="Каталог товаров с фильтрами и поиском" />
          <link rel="canonical" href={`${process.env.NEXT_PUBLIC_SITE_URL || ""}/catalog`} />
          <meta property="og:title" content="Каталог — 1sell Storefront" />
          <meta property="og:type" content="website" />
        </Head>
        <Header />
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24, color: '#111827' }}>
            Каталог
          </h1>
          
          {/* Двухколоночный layout */}
          <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 32 }}>
            {/* Левая панель - фильтры */}
            <aside>
              <SidebarFilters
                category=""
                searchQuery={q}
                priceMin={priceMin}
                priceMax={priceMax}
                onFiltersChange={handleDynamicFiltersChange}
                onCategorySelect={handleCategorySelect}
                initialFilters={dynamicFilters}
                style={{
                  backgroundColor: '#f9fafb',
                  padding: 20,
                  borderRadius: 8,
                  position: 'sticky',
                  top: 100
                }}
              />
            </aside>
            
            {/* Правая панель - товары */}
            <main>
              {/* Панель управления */}
              <div style={{ 
                display: 'flex', 
                gap: 16, 
                marginBottom: 24, 
                alignItems: 'center',
                flexWrap: 'wrap'
              }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <label style={{ fontSize: 14, fontWeight: 500 }}>Сортировка:</label>
                  <select 
                    value={sort} 
                    onChange={(e) => setSort(e.target.value)}
                    style={{ 
                      padding: '6px 12px', 
                      border: '1px solid #d1d5db', 
                      borderRadius: 6,
                      fontSize: 14
                    }}
                  >
                    <option value="">По умолчанию</option>
                    <option value="price_asc">Цена: по возрастанию</option>
                    <option value="price_desc">Цена: по убыванию</option>
                    <option value="title_asc">Название: А-Я</option>
                    <option value="title_desc">Название: Я-А</option>
                  </select>
                </div>
                
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <label style={{ fontSize: 14, fontWeight: 500 }}>На странице:</label>
                  <select 
                    value={pageSize} 
                    onChange={(e) => setPageSize(parseInt(e.target.value, 10))}
                    style={{ 
                      padding: '6px 12px', 
                      border: '1px solid #d1d5db', 
                      borderRadius: 6,
                      fontSize: 14
                    }}
                  >
                    <option value={12}>12</option>
                    <option value={24}>24</option>
                    <option value={48}>48</option>
                  </select>
                </div>
              </div>
              
              {/* Товары */}
              {isLoading ? (
                <div style={{ textAlign: 'center', padding: 40 }}>
                  <div>Загрузка товаров...</div>
                </div>
              ) : (
                <CatalogGrid 
                  products={pageItems} 
                  onAddToCart={addToCart}
                  isLoading={isLoading}
                />
              )}
              
              {/* Пагинация */}
              {totalPages > 1 && (
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'center', 
                  marginTop: 32,
                  gap: 8
                }}>
                  <button 
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    style={{
                      padding: '8px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 6,
                      background: page === 1 ? '#f9fafb' : 'white',
                      color: page === 1 ? '#9ca3af' : '#374151',
                      cursor: page === 1 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    Назад
                  </button>
                  
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        style={{
                          padding: '8px 12px',
                          border: '1px solid #d1d5db',
                          borderRadius: 6,
                          background: page === pageNum ? '#2563eb' : 'white',
                          color: page === pageNum ? 'white' : '#374151',
                          cursor: 'pointer'
                        }}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button 
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    style={{
                      padding: '8px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 6,
                      background: page === totalPages ? '#f9fafb' : 'white',
                      color: page === totalPages ? '#9ca3af' : '#374151',
                      cursor: page === totalPages ? 'not-allowed' : 'pointer'
                    }}
                  >
                    Вперед
                  </button>
                </div>
              )}
            </main>
          </div>
        </div>
      </>
    );
  }

  if (!currentCategory) {
    return (
      <>
        <Head>
          <title>Категория не найдена — 1sell Storefront</title>
        </Head>
        <Header />
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
          <h1>Категория не найдена</h1>
          <p>Запрашиваемая категория не существует.</p>
          <Link href="/catalog">← Вернуться в каталог</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>{currentCategory.title} — 1sell Storefront</title>
        <meta name="description" content={currentCategory.description || `Товары в категории ${currentCategory.title}`} />
        <link rel="canonical" href={`${process.env.NEXT_PUBLIC_SITE_URL || ""}/catalog/${categoryPath}`} />
        <meta property="og:title" content={`${currentCategory.title} — 1sell Storefront`} />
        <meta property="og:type" content="website" />
      </Head>
      
      <Header />
      
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
        {/* Breadcrumbs */}
        {breadcrumbs.length > 0 && (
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
              {breadcrumbs.map((item, index) => (
                <li key={index} style={{ display: 'flex', alignItems: 'center' }}>
                  {index > 0 && (
                    <span style={{ margin: '0 8px', color: '#d1d5db' }}>/</span>
                  )}
                  {item.isActive ? (
                    <span style={{ color: '#111827', fontWeight: 500 }}>
                      {item.label}
                    </span>
                  ) : (
                    <Link 
                      href={item.href}
                      style={{ 
                        textDecoration: 'none', 
                        color: '#6b7280',
                        transition: 'color 0.2s'
                      }}
                      onMouseEnter={(e) => (e.target as HTMLElement).style.color = '#2563eb'}
                      onMouseLeave={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        
        {/* Активные фильтры */}
        <ActiveFilters
          filters={dynamicFilters}
          facets={facets?.facets || null}
          onRemoveFilter={handleRemoveFilter}
          onClearAll={handleClearAllFilters}
        />
        
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8, color: '#111827' }}>
            {currentCategory.title}
          </h1>
          {currentCategory.description && (
            <p style={{ color: '#6b7280', fontSize: 16, marginBottom: 24 }}>
              {currentCategory.description}
            </p>
          )}
        </div>
        
        {/* Двухколоночный layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 32 }}>
          {/* Левая панель - фильтры */}
          <aside>
            <SidebarFilters
              category={categoryPath}
              searchQuery={q}
              priceMin={priceMin}
              priceMax={priceMax}
              onFiltersChange={handleDynamicFiltersChange}
              onCategorySelect={handleCategorySelect}
              initialFilters={dynamicFilters}
              style={{
                backgroundColor: '#f9fafb',
                padding: 20,
                borderRadius: 8,
                position: 'sticky',
                top: 100
              }}
            />
          </aside>
          
          {/* Правая панель - товары */}
          <main>
            {/* Панель управления */}
            <div style={{ 
              display: 'flex', 
              gap: 16, 
              marginBottom: 24, 
              alignItems: 'center',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <label style={{ fontSize: 14, fontWeight: 500 }}>Сортировка:</label>
                <select 
                  value={sort} 
                  onChange={(e) => setSort(e.target.value)}
                  style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6 }}
                >
                  <option value="">—</option>
                  <option value="price_asc">Цена ↑</option>
                  <option value="price_desc">Цена ↓</option>
                  <option value="updated_desc">Новинки</option>
                </select>
              </div>
              
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input 
                  placeholder="Цена от" 
                  value={priceMin} 
                  onChange={(e) => setPriceMin(e.target.value)} 
                  style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, width: 100 }}
                />
                <input 
                  placeholder="до" 
                  value={priceMax} 
                  onChange={(e) => setPriceMax(e.target.value)} 
                  style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, width: 100 }}
                />
              </div>
              
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 'auto' }}>
                <label style={{ fontSize: 14, fontWeight: 500 }}>На странице:</label>
                <select 
                  value={pageSize} 
                  onChange={(e) => setPageSize(parseInt(e.target.value, 10))}
                  style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6 }}
                >
                  {[12, 24, 48].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            
            {/* Пагинация сверху */}
            <div style={{ 
              display: "flex", 
              gap: 8, 
              alignItems: "center", 
              marginBottom: 16,
              justifyContent: 'center'
            }}>
              <button 
                disabled={page <= 1} 
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  background: page <= 1 ? '#f3f4f6' : '#fff',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer'
                }}
              >
                {"<"}
              </button>
              <span style={{ padding: '0 16px', fontSize: 14 }}>Стр. {page}</span>
              <button 
                disabled={end >= filteredItems.length} 
                onClick={() => setPage((p) => p + 1)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  background: end >= filteredItems.length ? '#f3f4f6' : '#fff',
                  cursor: end >= filteredItems.length ? 'not-allowed' : 'pointer'
                }}
              >
                {">"}
              </button>
            </div>
            
            {/* Товары */}
            {isLoading && (
              <div style={{ 
                display: "grid", 
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", 
                gap: 20 
              }}>
                {Array.from({ length: pageSize }).map((_, i) => (
                  <div key={i} style={{ 
                    border: "1px solid #e5e7eb", 
                    borderRadius: 8, 
                    padding: 16, 
                    background: "#f8f8f8", 
                    height: 200 
                  }} />
                ))}
              </div>
            )}
            
            {!isLoading && filteredItems.length === 0 && (
              <div style={{ 
                padding: 40, 
                textAlign: "center", 
                color: "#6b7280",
                fontSize: 16
              }}>
                Товары не найдены
              </div>
            )}
            
            {!isLoading && filteredItems.length > 0 && (
              <CatalogGrid 
                products={pageItems} 
                onAdd={(id, title, price) => { add({ productId: id, title, price }); }} 
              />
            )}
            
            {/* Пагинация снизу */}
            <div style={{ 
              display: "flex", 
              gap: 8, 
              alignItems: "center", 
              marginTop: 24,
              justifyContent: 'center'
            }}>
              <button 
                disabled={page <= 1} 
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  background: page <= 1 ? '#f3f4f6' : '#fff',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer'
                }}
              >
                {"<"}
              </button>
              <span style={{ padding: '0 16px', fontSize: 14 }}>Стр. {page}</span>
              <button 
                disabled={end >= filteredItems.length} 
                onClick={() => setPage((p) => p + 1)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  background: end >= filteredItems.length ? '#f3f4f6' : '#fff',
                  cursor: end >= filteredItems.length ? 'not-allowed' : 'pointer'
                }}
              >
                {">"}
              </button>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
