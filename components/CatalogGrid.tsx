import React from "react";
import type { Product } from "../lib/api";
import SafeImage from "./Image";

type Props = {
  products: Product[];
  onAdd: (productId: string, title: string, price?: number) => void;
  t: (key: string) => string;
};

export default function CatalogGrid({ products, onAdd, t }: Props) {
  return (
    <ul style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
      {products.map((p) => {
        const id = (p as any).id || (p as any).external_id || "";
        // Приоритет: primary_image_url > первое изображение из массива images
        const primaryImage = p.primary_image_url || (Array.isArray(p.images) ? p.images[0] : undefined);
        const minPrice = p.min_price;
        const priceAmount = minPrice?.amount;
        const currency = minPrice?.currency || 'RUB';

        return (
          <li key={id} style={{ border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
            <a href={`/product/${id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{(p as any).title}</div>
              {(p as any).brand && <div style={{ color: "#555", fontSize: 12 }}>{(p as any).brand}</div>}
              {(p as any).category && <div style={{ color: "#777", fontSize: 12 }}>{(p as any).category}</div>}
              {typeof priceAmount === 'number' && (
                <div style={{ color: "#2563eb", fontWeight: 600, fontSize: 16, marginTop: 4 }}>
                  {priceAmount.toLocaleString('ru-RU')} {currency}
                </div>
              )}
            </a>
            <div style={{ marginTop: 8 }}>
              <SafeImage 
                src={primaryImage} 
                alt={(p as any).title} 
                width={196} 
                height={140}
                style={{ borderRadius: 6 }}
              />
            </div>
            <div style={{ marginTop: 8 }}>
              <button onClick={() => onAdd(id, (p as any).title, priceAmount)}>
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


