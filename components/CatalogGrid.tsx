import React from "react";
import type { Product } from "../lib/api";

type Props = {
  products: Product[];
  onAdd: (productId: string, title: string) => void;
  t: (key: string) => string;
};

export default function CatalogGrid({ products, onAdd, t }: Props) {
  return (
    <ul style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
      {products.map((p) => {
        const id = (p as any).id || (p as any).external_id || "";
        const firstImage = Array.isArray((p as any).images) ? (p as any).images[0] : undefined;
        return (
          <li key={id} style={{ border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
            <a href={`/product/${id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{(p as any).title}</div>
              {(p as any).brand && <div style={{ color: "#555", fontSize: 12 }}>{(p as any).brand}</div>}
              {(p as any).category && <div style={{ color: "#777", fontSize: 12 }}>{(p as any).category}</div>}
            </a>
            {firstImage && (
              <div style={{ position: "relative", width: "100%", height: 140, marginTop: 8 }}>
                {/* We avoid Next/Image here to keep component generic */}
                <img src={firstImage} alt={(p as any).title} loading="lazy" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 6 }} />
              </div>
            )}
            <div style={{ marginTop: 8 }}>
              <button onClick={() => onAdd(id, (p as any).title)}>{t("add_to_cart")}</button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}


