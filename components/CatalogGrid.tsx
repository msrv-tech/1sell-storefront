import React, { useEffect, useState } from "react";
import useSWR from "swr";
import type { Product, Price } from "../lib/api";
import { listCatalogPrices } from "../lib/api";

type Props = {
  products: Product[];
  onAdd: (productId: string, title: string, price?: number) => void;
  t: (key: string) => string;
};

export default function CatalogGrid({ products, onAdd, t }: Props) {
  const [prices, setPrices] = useState<Record<string, Price>>({});

  // Загружаем цены для всех товаров
  useEffect(() => {
    const loadPrices = async () => {
      const priceMap: Record<string, Price> = {};
      
      for (const product of products) {
        const productId = (product as any).id || (product as any).external_id;
        if (productId) {
          try {
            const productPrices = await listCatalogPrices({ product_id: productId });
            if (productPrices.length > 0) {
              priceMap[productId] = productPrices[0]; // Берем первую цену
            }
          } catch (e) {
            console.warn(`Failed to load price for ${productId}:`, e);
          }
        }
      }
      
      setPrices(priceMap);
    };

    if (products.length > 0) {
      loadPrices();
    }
  }, [products]);
  return (
    <ul style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
      {products.map((p) => {
        const id = (p as any).id || (p as any).external_id || "";
        const firstImage = Array.isArray((p as any).images) ? (p as any).images[0] : undefined;
        const productPrice = prices[id];
        const priceValue = productPrice?.price;
        const currency = productPrice?.currency || 'RUB';
        
        return (
          <li key={id} style={{ border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
            <a href={`/product/${id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{(p as any).title}</div>
              {(p as any).brand && <div style={{ color: "#555", fontSize: 12 }}>{(p as any).brand}</div>}
              {(p as any).category && <div style={{ color: "#777", fontSize: 12 }}>{(p as any).category}</div>}
              {typeof priceValue === 'number' && (
                <div style={{ color: "#2563eb", fontWeight: 600, fontSize: 16, marginTop: 4 }}>
                  {priceValue.toLocaleString('ru-RU')} {currency}
                </div>
              )}
            </a>
            {firstImage && (
              <div style={{ position: "relative", width: "100%", height: 140, marginTop: 8 }}>
                {/* We avoid Next/Image here to keep component generic */}
                <img src={firstImage} alt={(p as any).title} loading="lazy" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 6 }} />
              </div>
            )}
            <div style={{ marginTop: 8 }}>
              <button onClick={() => onAdd(id, (p as any).title, priceValue)}>
                {t("add_to_cart")}
                {typeof priceValue === 'number' && ` — ${priceValue.toLocaleString('ru-RU')} ${currency}`}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}


