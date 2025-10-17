import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080/";
  const coreBase = base.endsWith("/") ? base : base + "/";
  
  const buildUrl = (suffix: string) => {
    const u = new URL(suffix, coreBase);
    const allowed = new Set(["category", "q", "brand", "price_min", "price_max"]);
    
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
    
    // Fallback для демо
    res.status(200).json({
      facets: {
        color: [
          { value: "Черный", count: 7 },
          { value: "Серый", count: 3 },
          { value: "Синий", count: 7 }
        ],
        size: [
          { value: "XS", count: 2 },
          { value: "S", count: 3 },
          { value: "M", count: 3 },
          { value: "L", count: 3 },
          { value: "XL", count: 1 },
          { value: "26", count: 1 },
          { value: "28", count: 1 },
          { value: "30", count: 1 },
          { value: "32", count: 1 },
          { value: "36", count: 1 },
          { value: "38", count: 1 },
          { value: "40", count: 1 },
          { value: "41", count: 1 },
          { value: "42", count: 1 },
          { value: "43", count: 1 },
          { value: "44", count: 1 },
          { value: "104", count: 2 },
          { value: "110", count: 2 },
          { value: "116", count: 2 },
          { value: "122", count: 2 }
        ]
      }
    });
  }
}
