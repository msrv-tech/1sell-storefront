import Head from "next/head";
import { useRouter } from "next/router";
import { useState } from "react";
import useSWR from "swr";
import { listCatalogProducts, listCatalogOffers, listCatalogPrices, Product, Offer, Price } from "../../lib/api";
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
  const { data: prices } = useSWR<Price[]>(offers && offers.length > 0 ? `prices:${id}` : null, async () => {
    const prices: Price[] = [];
    for (const offer of offers || []) {
      const offerId = offer.id || offer.sku;
      if (offerId) {
        try {
          const offerPrices = await listCatalogPrices({ offer_id: offerId });
          prices.push(...offerPrices);
        } catch (e) {
          console.warn(`Failed to load price for offer ${offerId}:`, e);
        }
      }
    }
    return prices;
  });
  const [selectedSku, setSelectedSku] = useState<string>("");
  const [qty, setQty] = useState<number>(1);
  const selected = (offers || []).find((o) => (o.sku || "") === selectedSku) || (offers && offers[0]);
  const selectedOfferId = selected?.id || selected?.sku;
  const selectedPrice = selectedOfferId ? 
    (prices || []).find(p => p.offer_id === selectedOfferId)?.price ?? 0 : 0;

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

      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0 }}>{t("offers")}</h2>
        {product && (
          <>
            <label>Кол-во:</label>
            <input type="number" value={qty} min={1} onChange={(e) => setQty(Math.max(1, parseInt(e.target.value || '1', 10)))} style={{ width: 80 }} />
            <button
              disabled={!selected}
              onClick={() => {
                const offerId = (selected as any)?.id || selected?.sku || product.id || product.external_id || "";
                add({ productId: offerId as string, title: product.title, price: selected?.price || 0, qty });
                show({ type: "success", text: "Добавлено в корзину" });
              }}
            >
              {t("add_to_cart")}{selected ? ` — ${selectedPrice * qty}` : ""}
            </button>
          </>
        )}
      </div>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(offers || []).map((o, idx) => {
          const offerId = o.id || o.sku;
          const offerPrice = offerId ? 
            (prices || []).find(p => p.offer_id === offerId)?.price : undefined;
          const currency = offerId ? 
            (prices || []).find(p => p.offer_id === offerId)?.currency || 'RUB' : 'RUB';
          
          return (
            <li key={o.id || `${idx}`} style={{ padding: 8, borderBottom: "1px solid #eee", display: 'flex', gap: 12, alignItems: 'center' }}>
              <input type="radio" name="offer" checked={(o.sku || "") === (selectedSku || offers?.[0]?.sku)} onChange={() => setSelectedSku(o.sku || "")} />
              <div>SKU: {o.sku || "—"}</div>
              <div>{t("price")}: {offerPrice != null ? `${offerPrice.toLocaleString('ru-RU')} ${currency}` : "—"}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}


