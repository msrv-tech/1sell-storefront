import Head from "next/head";
import { useRouter } from "next/router";
import useSWR from "swr";
import { listCatalogProducts, listCatalogOffers, Product, Offer } from "../../lib/api";
import { useCart } from "../../lib/cart_context";
import { useToast } from "../../lib/toast";
import { useI18n } from "../../lib/i18n";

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
  const { t } = useI18n();
  const { data: offers } = useSWR<Offer[]>(product ? `offers:${id}` : null, () => fetchOffers(id));

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <Head>
        <title>{product ? `${product.title} — 1sell` : "Товар — 1sell"}</title>
        {product?.description && <meta name="description" content={product.description} />}
        <link rel="canonical" href={(process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") + `/product/${id}`} />
        {product && <meta property="og:title" content={`${product.title} — 1sell`} />}
        <meta property="og:type" content="product" />
      </Head>
      <a href="/">{t("back_to_catalog")}</a>
      <h1>{t("product")}</h1>
      {!product && <div style={{ background: "#f8f8f8", height: 60, borderRadius: 8 }} />}
      {product && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 600 }}>{product.title}</div>
          {product.brand && <div style={{ color: "#666" }}>{product.brand}</div>}
          {product.category && <div style={{ color: "#777" }}>{product.category}</div>}
        </div>
      )}

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>{t("offers")}</h2>
        {product && (
          <button onClick={() => { add({ productId: product.id || product.external_id || "", title: product.title }); show({ type: "success", text: "Добавлено в корзину" }); }}>
            {t("add_to_cart")}
          </button>
        )}
      </div>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(offers || []).map((o, idx) => (
          <li key={o.id || `${idx}`} style={{ padding: 8, borderBottom: "1px solid #eee" }}>
            <div>SKU: {o.sku || "—"}</div>
            <div>{t("price")}: {o.price != null ? o.price : "—"} {o.currency || ""}</div>
            {product && (
              <button onClick={() => { add({ productId: o.sku || (product.id || product.external_id || ""), title: product.title, price: o.price || 0, qty: 1 }); show({ type: "success", text: "Добавлено в корзину" }); }}>
                {t("add_to_cart")}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}


