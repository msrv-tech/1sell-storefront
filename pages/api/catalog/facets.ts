import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080/";
  const coreBase = base.endsWith("/") ? base : base + "/";
  
  const buildUrl = (suffix: string) => {
    const u = new URL(suffix, coreBase);
    const allowed = new Set(["category", "q", "brand", "price_min", "price_max", "filters"]);
    
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === "string" && allowed.has(k)) {
        u.searchParams.set(k, v);
      }
    }
    
    return u;
  };

  try {
    const upstream = await fetch(buildUrl("catalog/facets").toString(), { 
      headers: { accept: "application/json" } 
    });
    
    if (!upstream.ok) {
      throw new Error(`Upstream error: ${upstream.status}`);
    }
    
    const data = await upstream.json();
    res.status(200).json(data);
  } catch (error) {
    console.error('Facets API error:', error);
    
    // В продакшене возвращаем ошибку, если Core API недоступен
    res.status(503).json({ 
      error: 'Facets service unavailable',
      message: 'Unable to fetch facets from core API'
    });
  }
}
