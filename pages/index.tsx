import Head from "next/head";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useCart } from "../lib/cart_context";
import { useToast } from "../lib/toast";
import { useI18n } from "../lib/i18n";
import { listCatalogProducts, Product } from "../lib/api";

const fetcher = async (key: string) => {
  const url = new URL(key);
  return await listCatalogProducts({
    category: url.searchParams.get("category") || undefined,
    q: url.searchParams.get("q") || undefined,
    page: parseInt(url.searchParams.get("page") || "1", 10) || 1,
    pageSize: parseInt(url.searchParams.get("pageSize") || "12", 10) || 12,
  });
};

export default function HomePage() {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Sync state with URL params
  useEffect(() => {
    const usp = new URLSearchParams(window.location.search);
    const qp = usp.get("q") || "";
    const cat = usp.get("category") || "";
    const p = parseInt(usp.get("page") || "1", 10) || 1;
    const ps = parseInt(usp.get("pageSize") || "12", 10) || 12;
    setQ(qp);
    setCategory(cat);
    setPage(p);
    setPageSize(ps);
  }, []);
  const key = useMemo(() => {
    const url = new URL("/catalog", "http://local");
    if (category) url.searchParams.set("category", category);
    if (q) url.searchParams.set("q", q);
    url.searchParams.set("page", String(page));
    url.searchParams.set("pageSize", String(pageSize));
    return url.toString();
  }, [category, q, page, pageSize]);

  const { data, error, isLoading } = useSWR<Product[]>(key, fetcher, { revalidateOnFocus: false });

  const items = data || [];
  const { add } = useCart();
  const { show } = useToast();
  const { t } = useI18n();
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const pageItems = items.slice(start, end);

  function applyFilters() {
    const usp = new URLSearchParams();
    if (q) usp.set("q", q);
    if (category) usp.set("category", category);
    usp.set("page", String(page));
    usp.set("pageSize", String(pageSize));
    const next = `${window.location.pathname}?${usp.toString()}`;
    window.history.replaceState(null, "", next);
  }

  useEffect(() => { applyFilters(); }, [q, category, page, pageSize]);

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
      <Head>
        <title>Каталог — 1sell Storefront</title>
        <meta name="description" content="Каталог товаров с фильтрами и поиском" />
        <link rel="canonical" href={(process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") + "/"} />
        <meta property="og:title" content="Каталог — 1sell Storefront" />
        <meta property="og:type" content="website" />
      </Head>
      <h1>{t("catalog")}</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <label style={{ display: "none" }} htmlFor="search-input">{t("search")}</label>
        <input id="search-input"
          placeholder={t("search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1, padding: 8 }}
        />
        <label style={{ display: "none" }} htmlFor="category-input">{t("category")}</label>
        <input id="category-input"
          placeholder={t("category")}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{ width: 200, padding: 8 }}
        />
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
        <label>На странице:</label>
        <select value={pageSize} onChange={(e) => setPageSize(parseInt(e.target.value, 10))}>
          {[12, 24, 48].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>{"<"}</button>
        <span>Стр. {page}</span>
        <button disabled={end >= items.length} onClick={() => setPage((p) => p + 1)}>{">"}</button>
      </div>
      {isLoading && (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
          {Array.from({ length: pageSize }).map((_, i) => (
            <li key={i} style={{ border: "1px solid #eee", borderRadius: 8, padding: 12, background: "#f8f8f8", height: 96 }} />
          ))}
        </ul>
      )}
      {error && (show({ type: "error", text: "Ошибка загрузки каталога" }), <p>Ошибка загрузки</p>)}
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
        {pageItems.map((p) => {
          const id = p.id || p.external_id || "";
          return (
            <li key={id} style={{ border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
              <a href={`/product/${id}`} style={{ textDecoration: "none", color: "inherit" }}>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>{p.title}</div>
                {p.brand && <div style={{ color: "#555", fontSize: 12 }}>{p.brand}</div>}
                {p.category && <div style={{ color: "#777", fontSize: 12 }}>{p.category}</div>}
              </a>
              {Array.isArray((p as any).images) && (p as any).images[0] && (
                <div style={{ position: "relative", width: "100%", height: 140, marginTop: 8 }}>
                  <Image src={(p as any).images[0]} alt={p.title} fill sizes="(max-width: 960px) 100vw, 33vw" style={{ objectFit: "cover", borderRadius: 6 }} />
                </div>
              )}
              <div style={{ marginTop: 8 }}>
                <button onClick={() => { add({ productId: id, title: p.title }); show({ type: "success", text: "Добавлено в корзину" }); }}>{t("add_to_cart")}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}


