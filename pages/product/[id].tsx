import { useRouter } from "next/router";
import useSWR from "swr";
import { listCatalogProducts, listCatalogOffers, Product, Offer } from "../../lib/api";

const fetchOffers = async (product_id: string) => await listCatalogOffers({ product_id });

export default function ProductPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const { data: products } = useSWR<Product[]>(id ? `product:${id}` : null, async () => {
    const all = await listCatalogProducts({});
    return all.filter(p => (p.id || p.external_id) === id);
  });
  const product = products?.[0];
  const { data: offers } = useSWR<Offer[]>(product ? `offers:${id}` : null, () => fetchOffers(id));

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <a href="/">← Каталог</a>
      <h1>Товар</h1>
      {!product && <p>Загрузка…</p>}
      {product && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 600 }}>{product.title}</div>
          {product.brand && <div style={{ color: "#666" }}>{product.brand}</div>}
          {product.category && <div style={{ color: "#777" }}>{product.category}</div>}
        </div>
      )}

      <h2>Офферы</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(offers || []).map((o, idx) => (
          <li key={o.id || `${idx}`} style={{ padding: 8, borderBottom: "1px solid #eee" }}>
            <div>SKU: {o.sku || "—"}</div>
            <div>Цена: {o.price != null ? o.price : "—"} {o.currency || ""}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}


