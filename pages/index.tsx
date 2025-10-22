import Head from "next/head";
import { useRouter } from "next/router";
import CatalogGrid from "../components/CatalogGrid";
import SidebarFilters from "../components/SidebarFilters";
import ActiveFilters from "../components/ActiveFilters";
import Header from "../components/Header";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useCart } from "../lib/cart_context";
import { useToast } from "../lib/toast";
import { useI18n } from "../lib/i18n";
import { listCatalogProducts, listCatalogOffers, getCatalogFacets, Product, Category, Offer, Facets } from "../lib/api";
import { isProductInCategory } from "../lib/category-utils";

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

  // Используем серверную фильтрацию через API
  return await listCatalogProducts(params);
};

export default function HomePage() {
  const router = useRouter();
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [sort, setSort] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string[]>>({});

  // Sync state with URL params
  useEffect(() => {
    const usp = new URLSearchParams(window.location.search);
    const qp = usp.get("q") || "";
    const cat = usp.get("category") || "";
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
    setCategory(cat);
    setPage(p);
    setPageSize(ps);
    setSort(srt);
    setPriceMin(pmin);
    setPriceMax(pmax);
    setDynamicFilters(filters);
  }, [router.asPath]);
  
  const key = useMemo(() => {
    const url = new URL("/catalog", "http://local");
    if (category) url.searchParams.set("category", category);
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
  }, [category, q, page, pageSize, sort, priceMin, priceMax, dynamicFilters]);

  const { data, error, isLoading } = useSWR<Product[]>(key, fetcher);
  const { show } = useToast();
  useEffect(() => {
    if (error) {
      show({ type: "error", text: "Ошибка загрузки каталога" });
    }
  }, [error, show]);

  // Загружаем фасеты для отображения labels в активных фильтрах
  const { data: facets } = useSWR<Facets>("facets", async () => {
    const params: any = {};
    if (category) params.category = category;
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
        setCategory(category.code);
        setPage(1); // Сбрасываем на первую страницу при выборе категории
      };

  const items = data || [];
  const { add } = useCart();
  const { t } = useI18n();

  // Фильтрация происходит на сервере через API
  const filteredItems = items;

  // Проверяем, что серверная фильтрация работает
  const hasActiveFilters = Object.keys(dynamicFilters).length > 0 || priceMin || priceMax || q;
  const serverFilteringWorking = !hasActiveFilters || 
    (hasActiveFilters && filteredItems.length < items.length) ||
    (hasActiveFilters && filteredItems.length === 0);

  // Если есть активные фильтры, но серверная фильтрация не работает
  const showFilteringError = hasActiveFilters && !serverFilteringWorking && items.length > 0;

  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const pageItems = filteredItems.slice(start, end);

  function applyFilters() {
    const usp = new URLSearchParams();
    if (q) usp.set("q", q);
    if (category) usp.set("category", category);
    usp.set("page", String(page));
    usp.set("pageSize", String(pageSize));
    if (sort) usp.set('sort', sort);
    if (priceMin) usp.set('price_min', priceMin);
    if (priceMax) usp.set('price_max', priceMax);
    
    // Добавляем динамические фильтры в URL
    if (Object.keys(dynamicFilters).length > 0) {
      usp.set('filters', JSON.stringify(dynamicFilters));
    }
    
    const next = `${window.location.pathname}?${usp.toString()}`;
    window.history.replaceState(null, "", next);
  }

  useEffect(() => { applyFilters(); }, [q, category, page, pageSize, sort, priceMin, priceMax, dynamicFilters]);

  return (
    <>
      <Head>
        <title>Каталог — 1sell Storefront</title>
        <meta name="description" content="Каталог товаров с фильтрами и поиском" />
        <link rel="canonical" href={(process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") + "/"} />
        <meta property="og:title" content="Каталог — 1sell Storefront" />
        <meta property="og:type" content="website" />
      </Head>
      
      <Header />
      
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24, color: '#111827' }}>
          {t("catalog")}
        </h1>
        
        {/* Активные фильтры */}
        <ActiveFilters
          filters={dynamicFilters}
          facets={facets?.facets || null}
          onRemoveFilter={handleRemoveFilter}
          onClearAll={handleClearAllFilters}
        />
        
        {/* Двухколоночный layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 32 }}>
          {/* Левая панель - фильтры */}
          <aside>
                <SidebarFilters
                  category={category}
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


