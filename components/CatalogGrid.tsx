import React from "react";
import type { Product } from "../lib/api";
import SafeImage from "./Image";
import { getProductCategoryDisplay } from "../lib/category-utils";

type Props = {
  products: Product[];
  onAdd: (productId: string, title: string, price?: number) => void;
  t: (key: string) => string;
};

export default function CatalogGrid({ products, onAdd, t }: Props) {
  return (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
      {products.map((p) => {
        const id = (p as any).id || (p as any).external_id || "";
        // Приоритет: primary_image_url > первое изображение из массива images
        const primaryImage = p.primary_image_url || (Array.isArray(p.images) ? p.images[0] : undefined);
        const minPrice = p.min_price;
        const priceAmount = minPrice?.amount;
        const currency = minPrice?.currency || 'RUB';

        return (
              <li key={id} style={{ 
                border: "1px solid #e5e7eb", 
                borderRadius: 12, 
                padding: 16,
                backgroundColor: '#fff',
                transition: 'box-shadow 0.2s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
              >
                <a href={`/product/${id}`} style={{ textDecoration: "none", color: "inherit" }}>
                  <div style={{ marginBottom: 12 }}>
                    <SafeImage 
                      src={primaryImage} 
                      alt={(p as any).title} 
                      width={248} 
                      height={180}
                      style={{ borderRadius: 8, width: '100%', height: 180, objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 16, lineHeight: 1.4 }}>
                    {(p as any).title}
                  </div>
                  {(p as any).brand && (
                    <div style={{ color: "#6b7280", fontSize: 14, marginBottom: 4 }}>
                      {(p as any).brand}
                    </div>
                  )}
                  {/* Отображаем категорию товара */}
                  {getProductCategoryDisplay(p) && (
                    <div style={{ color: "#9ca3af", fontSize: 12, marginBottom: 8 }}>
                      {getProductCategoryDisplay(p)}
                    </div>
                  )}
                  {typeof priceAmount === 'number' && (
                    <div style={{ color: "#2563eb", fontWeight: 700, fontSize: 18 }}>
                      {priceAmount.toLocaleString('ru-RU')} {currency}
                    </div>
                  )}
                </a>
                <div style={{ marginTop: 12 }}>
                  <button 
                    onClick={() => onAdd(id, (p as any).title, priceAmount)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      backgroundColor: '#2563eb',
                      color: 'white',
                      border: 'none',
                      borderRadius: 8,
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1d4ed8'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
                  >
                    {t("add_to_cart")}
                    {typeof priceAmount === 'number' && ` — ${priceAmount.toLocaleString('ru-RU')} ${currency}`}
                  </button>
                </div>
              </li>
        );
      })}
    </ul>
  );
}


