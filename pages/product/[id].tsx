import Head from "next/head";
import { useRouter } from "next/router";
import { useState, useEffect, useMemo } from "react";
import useSWR from "swr";
import { getProduct, getProductOffers, Product, Offer } from "../../lib/api";
import SpecsTable from "../../components/SpecsTable";
import OfferSelector from "../../components/OfferSelector";
import SafeHtmlRenderer from "../../components/SafeHtmlRenderer";
import ReviewsSection from "../../components/ReviewsSection";
import Header from "../../components/Header";

export default function ProductPage() {
  const router = useRouter();
  const { id } = router.query;
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);

  // Загружаем данные товара
  const { data: product, error: productError } = useSWR<Product>(
    id ? `product-${id}` : null,
    () => getProduct(id as string)
  );

  // Загружаем оферы товара
  const { data: offers, error: offersError } = useSWR<Offer[]>(
    id ? `offers-${id}` : null,
    () => getProductOffers(id as string)
  );

  // Устанавливаем первый офер как выбранный по умолчанию
  useEffect(() => {
    if (offers && offers.length > 0 && !selectedOffer) {
      setSelectedOffer(offers[0]);
    }
  }, [offers, selectedOffer]);

  const handleOfferChange = (offer: Offer) => {
    setSelectedOffer(offer);
  };

  if (productError || offersError) {
    return (
      <>
        <Head>
          <title>Ошибка — 1sell Storefront</title>
        </Head>
        <Header />
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <h1 style={{ fontSize: 24, color: '#ef4444', marginBottom: 16 }}>
              Товар не найден
            </h1>
            <p style={{ color: '#6b7280', marginBottom: 24 }}>
              Запрашиваемый товар не существует или был удален
            </p>
            <button
              onClick={() => router.push('/')}
              style={{
                padding: '12px 24px',
                backgroundColor: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: 500
              }}
            >
              Вернуться в каталог
            </button>
          </div>
        </div>
      </>
    );
  }

  if (!product || !offers) {
    return (
      <>
        <Head>
          <title>Загрузка — 1sell Storefront</title>
        </Head>
        <Header />
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ fontSize: 18, color: '#6b7280' }}>
              Загрузка товара...
            </div>
          </div>
        </div>
      </>
    );
  }

  const pageTitle = `${product.title} — 1sell Storefront`;
  const pageDescription = product.description || `Купить ${product.title} в интернет-магазине 1sell`;

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <link rel="canonical" href={`${process.env.NEXT_PUBLIC_SITE_URL || ""}/product/${id}`} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:type" content="product" />
        {product.primary_image_url && (
          <meta property="og:image" content={product.primary_image_url} />
        )}
      </Head>

      <Header />

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
        {/* Хлебные крошки */}
        <nav style={{ marginBottom: 24 }}>
          <ol style={{
            display: 'flex',
            alignItems: 'center',
            listStyle: 'none',
            padding: 0,
            margin: 0,
            fontSize: 14,
            color: '#6b7280'
          }}>
            <li>
              <a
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
              </a>
            </li>
            <li style={{ margin: '0 8px', color: '#d1d5db' }}>/</li>
            <li>
              <a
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
              </a>
            </li>
            <li style={{ margin: '0 8px', color: '#d1d5db' }}>/</li>
            <li style={{ color: '#111827', fontWeight: 500 }}>
              {product.title}
            </li>
          </ol>
        </nav>

        {/* Основной контент товара */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, marginBottom: 48 }}>
          {/* Левая колонка - изображения */}
          <div>
            {(() => {
              // Приоритет: изображение выбранного офера > основное изображение продукта
              const primaryImage = selectedOffer?.images?.[0] || 
                                 product.primary_image_url || 
                                 (Array.isArray(product.images) ? product.images[0] : undefined);
              
              return primaryImage ? (
                <img
                  key={primaryImage} // Принудительное обновление при смене изображения
                  src={primaryImage}
                  alt={product.title}
                  style={{
                    width: '100%',
                    height: 'auto',
                    borderRadius: 8,
                    border: '1px solid #e5e7eb'
                  }}
                />
              ) : (
                <div style={{
                  width: '100%',
                  aspectRatio: '1',
                  backgroundColor: '#f3f4f6',
                  borderRadius: 8,
                  border: '1px solid #e5e7eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#9ca3af',
                  fontSize: 16
                }}>
                  Изображение недоступно
                </div>
              );
            })()}
          </div>

          {/* Правая колонка - информация о товаре */}
          <div>
            <h1 style={{ 
              fontSize: 32, 
              fontWeight: 700, 
              marginBottom: 16, 
              color: '#111827',
              lineHeight: 1.2
            }}>
              {product.title}
            </h1>

            {product.brand && (
              <p style={{ 
                fontSize: 16, 
                color: '#6b7280', 
                marginBottom: 16 
              }}>
                Бренд: <span style={{ fontWeight: 500, color: '#374151' }}>{product.brand}</span>
              </p>
            )}

            {product.description_html && (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ 
                  fontSize: 18, 
                  fontWeight: 600, 
                  marginBottom: 8, 
                  color: '#111827' 
                }}>
                  Описание
                </h2>
                <SafeHtmlRenderer 
                  html={product.description_html} 
                  className="text-gray-600 leading-relaxed"
                />
              </div>
            )}

            {/* Селектор вариантов */}
            <OfferSelector
              offers={offers}
              selectedOfferId={selectedOffer?.id}
              onOfferChange={handleOfferChange}
              style={{ marginBottom: 24 }}
            />

            {/* Цена и кнопка покупки */}
            {selectedOffer?.price && (
              <div style={{ 
                padding: 24, 
                backgroundColor: '#f9fafb', 
                borderRadius: 8, 
                border: '1px solid #e5e7eb',
                marginBottom: 24
              }}>
                <div style={{ 
                  fontSize: 24, 
                  fontWeight: 700, 
                  color: '#111827',
                  marginBottom: 16
                }}>
                  {selectedOffer.price.amount.toLocaleString()} {selectedOffer.price.currency}
                </div>
                <button style={{
                  width: '100%',
                  padding: '16px 24px',
                  backgroundColor: '#2563eb',
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
                onMouseLeave={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
                >
                  В корзину
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Характеристики товара и атрибуты офера */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48 }}>
          {/* Характеристики товара */}
          <SpecsTable
            attributes={product.attributes || {}}
            title="Характеристики товара"
          />

          {/* Атрибуты выбранного офера */}
          {selectedOffer && (
            <SpecsTable
              attributes={selectedOffer.attributes || {}}
              title="Атрибуты выбранного варианта"
            />
          )}
        </div>

        {/* Секция отзывов */}
        <ReviewsSection productId={product.id || ''} />
      </div>
    </>
  );
}