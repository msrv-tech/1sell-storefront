import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useCart } from "../../lib/cart_context";
import { useToast } from "../../lib/toast";
import { useI18n } from "../../lib/i18n";
import { listCatalogProducts, getCatalogCategories, Product, Category } from "../../lib/api";
import CatalogGrid from "../../components/CatalogGrid";
import SidebarFilters from "../../components/SidebarFilters";
import Header from "../../components/Header";

const fetcher = async (key: string) => {
  const url = new URL(key);
  const params: any = {
    category: url.searchParams.get("category") || undefined,
    q: url.searchParams.get("q") || undefined,
    page: parseInt(url.searchParams.get("page") || "1", 10) || 1,
    pageSize: parseInt(url.searchParams.get("pageSize") || "12", 10) || 12,
    sort: url.searchParams.get('sort') || undefined,
    brand: url.searchParams.get('brand') || undefined,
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
  const categoryCode = typeof router.query.category === "string" ? router.query.category : "";
  
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [sort, setSort] = useState("");
  const [brand, setBrand] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string[]>>({});

  // Загружаем информацию о категории
  const { data: categories } = useSWR<Category[]>("categories", async () => {
    const data = await getCatalogCategories();
    return data;
  });

  const currentCategory = useMemo(() => {
    return categories?.find(cat => cat.code === categoryCode);
  }, [categories, categoryCode]);

  // Sync state with URL params
  useEffect(() => {
    const usp = new URLSearchParams(window.location.search);
    const qp = usp.get("q") || "";
    const p = parseInt(usp.get("page") || "1", 10) || 1;
    const ps = parseInt(usp.get("pageSize") || "12", 10) || 12;
    const srt = usp.get('sort') || '';
    const br = usp.get('brand') || '';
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
    setBrand(br);
    setPriceMin(pmin);
    setPriceMax(pmax);
    setDynamicFilters(filters);
  }, []);
  
  const key = useMemo(() => {
    const url = new URL("/catalog", "http://local");
    if (categoryCode) url.searchParams.set("category", categoryCode);
    if (q) url.searchParams.set("q", q);
    url.searchParams.set("page", String(page));
    url.searchParams.set("pageSize", String(pageSize));
    if (sort) url.searchParams.set('sort', sort);
    if (brand) url.searchParams.set('brand', brand);
    if (priceMin) url.searchParams.set('price_min', priceMin);
    if (priceMax) url.searchParams.set('price_max', priceMax);
    
    // Добавляем динамические фильтры в URL
    if (Object.keys(dynamicFilters).length > 0) {
      url.searchParams.set('filters', JSON.stringify(dynamicFilters));
    }
    
    return url.toString();
  }, [categoryCode, q, page, pageSize, sort, brand, priceMin, priceMax, dynamicFilters]);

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

  // Обработчик для выбора категории
  const handleCategorySelect = (category: Category) => {
    router.push(`/catalog/${category.code}`);
  };

  const items = data || [];
  const { add } = useCart();
  const { t } = useI18n();

  // Клиентская фильтрация товаров
  const filteredItems = useMemo(() => {
    if (Object.keys(dynamicFilters).length === 0) {
      return items;
    }

    return items.filter(item => {
      // Простая фильтрация по атрибутам товара
      for (const [filterName, filterValues] of Object.entries(dynamicFilters)) {
        if (filterValues.length === 0) continue;
        
        // Проверяем атрибуты товара
        const itemValue = item.attributes?.[filterName];
        if (itemValue && !filterValues.includes(String(itemValue))) {
          return false;
        }
        
        // Для демо: если атрибуты не найдены, пропускаем фильтр
        // (в реальном проекте товары должны иметь соответствующие атрибуты)
        if (!itemValue) {
          // Показываем все товары, если атрибут не найден
          continue;
        }
      }
      return true;
    });
  }, [items, dynamicFilters]);

  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const pageItems = filteredItems.slice(start, end);

  function applyFilters() {
    const usp = new URLSearchParams();
    if (q) usp.set("q", q);
    usp.set("page", String(page));
    usp.set("pageSize", String(pageSize));
    if (sort) usp.set('sort', sort);
    if (brand) usp.set('brand', brand);
    if (priceMin) usp.set('price_min', priceMin);
    if (priceMax) usp.set('price_max', priceMax);
    
    // Добавляем динамические фильтры в URL
    if (Object.keys(dynamicFilters).length > 0) {
      usp.set('filters', JSON.stringify(dynamicFilters));
    }
    
    const next = `/catalog/${categoryCode}?${usp.toString()}`;
    window.history.replaceState(null, "", next);
  }

  useEffect(() => { applyFilters(); }, [q, page, pageSize, sort, brand, priceMin, priceMax, dynamicFilters, categoryCode]);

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
          <a href="/">← Вернуться в каталог</a>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>{currentCategory.title} — 1sell Storefront</title>
        <meta name="description" content={currentCategory.description || `Товары в категории ${currentCategory.title}`} />
        <link rel="canonical" href={`${process.env.NEXT_PUBLIC_SITE_URL || ""}/catalog/${categoryCode}`} />
        <meta property="og:title" content={`${currentCategory.title} — 1sell Storefront`} />
        <meta property="og:type" content="website" />
      </Head>
      
      <Header />
      
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ marginBottom: 16 }}>
          <a href="/" style={{ textDecoration: 'none', color: '#6b7280' }}>← Каталог</a>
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
              category={categoryCode}
              searchQuery={q}
              brand={brand}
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
                  placeholder="Бренд" 
                  value={brand} 
                  onChange={(e) => setBrand(e.target.value)}
                  style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, width: 120 }}
                />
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
                t={t} 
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
