import { useMemo, useState } from "react";
import useSWR from "swr";
import { listCatalogProducts, Product } from "../lib/api";

const fetcher = async (key: string) => {
  const url = new URL(key);
  return await listCatalogProducts({ category: url.searchParams.get("category") || undefined, q: url.searchParams.get("q") || undefined });
};

export default function HomePage() {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const key = useMemo(() => {
    const url = new URL("/catalog", "http://local");
    if (category) url.searchParams.set("category", category);
    if (q) url.searchParams.set("q", q);
    return url.toString();
  }, [category, q]);

  const { data, error, isLoading } = useSWR<Product[]>(key, fetcher, { revalidateOnFocus: false });

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
      <h1>Каталог</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input
          placeholder="Поиск"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1, padding: 8 }}
        />
        <input
          placeholder="Категория"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{ width: 200, padding: 8 }}
        />
      </div>
      {isLoading && <p>Загрузка…</p>}
      {error && <p>Ошибка загрузки</p>}
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
        {(data || []).map((p) => (
          <li key={p.id || p.external_id} style={{ border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{p.title}</div>
            {p.brand && <div style={{ color: "#555", fontSize: 12 }}>{p.brand}</div>}
            {p.category && <div style={{ color: "#777", fontSize: 12 }}>{p.category}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}


