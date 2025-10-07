import Head from "next/head";
import { useRouter } from "next/router";
import useSWR from "swr";
import { listCatalogProducts, listCatalogOffers, Product, Offer } from "../../lib/api";
import { useCart } from "../../lib/cart_context";
import { useToast } from "../../lib/toast";

const fetchOffers = async (product_id: string) => await listCatalogOffers({ product_id });

export default function ProductPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const { data: products } = useSWR<Product[]>(id ? `product:${id}` : null, async () => {
    const all = await listCatalogProducts({});
    return all.filter(p => (p.id || p.external_id) === id);
  });
  const product = products?.[0];
  const { add } = useCart();
  const { show } = useToast();
  const { data: offers } = useSWR<Offer[]>(product ? `offers:${id}` : null, () => fetchOffers(id));

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <Head>
        <title>{product ? `${product.title} — 1sell` : "Товар — 1sell"}</title>
        {product?.description && <meta name="description" content={product.description} />}
      </Head>
      <a href="/">← Каталог</a>
      <h1>Товар</h1>
      {!product && <div style={{ background: "#f8f8f8", height: 60, borderRadius: 8 }} />}
      {product && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 600 }}>{product.title}</div>
          {product.brand && <div style={{ color: "#666" }}>{product.brand}</div>}
          {product.category && <div style={{ color: "#777" }}>{product.category}</div>}
        </div>
      )}

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>Офферы</h2>
        {product && (
          <button onClick={() => { add({ productId: product.id || product.external_id || "", title: product.title }); show({ type: "success", text: "Добавлено в корзину" }); }}>
            В корзину
          </button>
        )}
      </div>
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


