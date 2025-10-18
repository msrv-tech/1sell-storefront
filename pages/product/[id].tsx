import Head from "next/head";
import { useRouter } from "next/router";
import { useState } from "react";
import useSWR from "swr";
import { listCatalogProducts, listCatalogOffers, Product, Offer } from "../../lib/api";
import { useCart } from "../../lib/cart_context";
import { useToast } from "../../lib/toast";
import { useI18n } from "../../lib/i18n";
import Gallery from "../../components/Gallery";
import VideoPreview from "../../components/VideoPreview";
import Header from "../../components/Header";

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
  const [selectedSku, setSelectedSku] = useState<string>("");
  const [qty, setQty] = useState<number>(1);
  const selected = (offers || []).find((o) => (o.sku || "") === selectedSku) || (offers && offers[0]);
  const selectedPrice = selected?.price?.amount ?? product?.min_price?.amount ?? 0;

  return (
    <>
      <Head>
        <title>{product ? `${product.title} — 1sell` : "Товар — 1sell"}</title>
        {product?.description && <meta name="description" content={product.description} />}
        <link rel="canonical" href={(process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") + `/product/${id}`} />
        {product && <meta property="og:title" content={`${product.title} — 1sell`} />}
        <meta property="og:type" content="product" />
      </Head>
      
      <Header />
      
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: 16 }}>
        <a href="/">{t("back_to_catalog")}</a>
      <h1>{t("product")}</h1>
      {!product && <div style={{ background: "#f8f8f8", height: 60, borderRadius: 8 }} />}
      {product && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 600 }}>{product.title}</div>
          {product.brand && <div style={{ color: "#666" }}>{product.brand}</div>}
          {product.category && <div style={{ color: "#777" }}>{product.category}</div>}
          {product.description && (
            <div style={{ marginTop: 12, fontSize: 16, lineHeight: 1.5, color: "#444" }}>
              {product.description}
            </div>
          )}
        </div>
      )}

      {/* Галерея изображений */}
      {(selected || product) && (
        <div style={{ marginBottom: 24 }}>
          <Gallery 
            images={selected?.images || product?.images || (product?.primary_image_url ? [product.primary_image_url] : [])} 
            alt={product?.title || 'Товар'} 
            style={{ maxWidth: 600 }}
          />
        </div>
      )}

      {/* Видео превью */}
      {selected && selected.videos && selected.videos.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <VideoPreview videos={selected.videos} />
        </div>
      )}

      {/* Цена товара */}
      {product && selectedPrice > 0 && (
        <div style={{ marginBottom: 16, fontSize: 24, fontWeight: 600, color: '#2563eb' }}>
          {selectedPrice.toLocaleString('ru-RU')} {product.min_price?.currency || 'RUB'}
        </div>
      )}

      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0 }}>{t("offers")}</h2>
        {product && (
          <>
            <label>Кол-во:</label>
            <input type="number" value={qty} min={1} onChange={(e) => setQty(Math.max(1, parseInt(e.target.value || '1', 10)))} style={{ width: 80 }} />
            <button
              disabled={!product}
              onClick={() => {
                const offerId = (selected as any)?.id || selected?.sku || product.id || product.external_id || "";
                const price = typeof selected?.price === 'number' ? selected.price : selected?.price?.amount || product?.min_price?.amount || 0;
                add({ productId: offerId as string, title: product.title, price, qty });
              }}
            >
              {t("add_to_cart")}{product ? ` — ${selectedPrice * qty}` : ""}
            </button>
          </>
        )}
      </div>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(offers || []).map((o, idx) => {
          const offerPrice = o.price;
          const priceAmount = offerPrice?.amount;
          const currency = offerPrice?.currency || 'RUB';
          
          return (
            <li key={o.id || `${idx}`} style={{ padding: 8, borderBottom: "1px solid #eee", display: 'flex', gap: 12, alignItems: 'center' }}>
              <input type="radio" name="offer" checked={(o.sku || "") === (selectedSku || offers?.[0]?.sku)} onChange={() => setSelectedSku(o.sku || "")} />
              <div>SKU: {o.sku || "—"}</div>
              <div>{t("price")}: {priceAmount != null ? `${priceAmount.toLocaleString('ru-RU')} ${currency}` : "—"}</div>
              {o.images && o.images.length > 0 && (
                <div style={{ fontSize: 12, color: '#666' }}>
                  {o.images.length} изображений
                </div>
              )}
              {o.videos && o.videos.length > 0 && (
                <div style={{ fontSize: 12, color: '#666' }}>
                  {o.videos.length} видео
                </div>
              )}
            </li>
          );
        })}
      </ul>
      </div>
    </>
  );
}


