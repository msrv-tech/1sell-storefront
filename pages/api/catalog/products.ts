import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080/";
  const coreBase = base.endsWith("/") ? base : base + "/";
  const buildUrl = (suffix: string) => {
    const u = new URL(suffix, coreBase); // preserve base path (/api/v1/)
    const allowed = new Set(["category", "q", "page", "pageSize", "sort", "brand", "price_min", "price_max"]);
    
    // Добавляем поддержку динамических фильтров
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === "string" && allowed.has(k)) {
        u.searchParams.set(k, v);
      } else if (typeof v === "string" && k.startsWith("filter_")) {
        // Поддерживаем параметры вида filter_color, filter_size и т.д.
        const filterName = k.replace("filter_", "");
        u.searchParams.set(filterName, v);
      }
    }
    
    // Обрабатываем JSON фильтры из параметра filters
    const filtersParam = req.query.filters;
    if (typeof filtersParam === "string") {
      try {
        const filters = JSON.parse(filtersParam);
        Object.entries(filters).forEach(([key, values]) => {
          if (Array.isArray(values)) {
            values.forEach(value => u.searchParams.append(key, String(value)));
          } else {
            u.searchParams.set(key, String(values));
          }
        });
      } catch (e) {
        console.warn('Failed to parse filters:', e);
      }
    }
    
    return u;
  };
  try {
    let upstream = await fetch(buildUrl("catalog/products").toString(), { headers: { accept: "application/json" } });
    if (upstream.status === 404) {
      upstream = await fetch(buildUrl("catalog/products/").toString(), { headers: { accept: "application/json" } });
    }
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader("content-type", upstream.headers.get("content-type") || "application/json");
    if (upstream.ok) {
      res.setHeader("cache-control", "public, max-age=30, s-maxage=60, stale-while-revalidate=120");
    }
    res.send(text);
  } catch (e: any) {
    res.status(502).json({ error: "Bad Gateway", message: String(e?.message || e) });
  }
}


