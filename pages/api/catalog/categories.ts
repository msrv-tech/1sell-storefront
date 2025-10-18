import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=1800');
  
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080/";
  const coreBase = base.endsWith("/") ? base : base + "/";
  
  const buildUrl = (suffix: string) => {
    const u = new URL(suffix, coreBase);
    
    // Поддерживаем параметры для фильтрации категорий
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === "string") {
        u.searchParams.set(k, v);
      }
    }
    
    return u;
  };

  try {
    const upstream = await fetch(buildUrl("catalog/categories").toString(), { 
      headers: { accept: "application/json" } 
    });
    
    if (!upstream.ok) {
      throw new Error(`Upstream error: ${upstream.status}`);
    }
    
    const data = await upstream.json();
    res.status(200).json(data);
  } catch (error) {
    console.error('Categories API error:', error);
    
    // Fallback для демо - иерархическая структура категорий
    res.status(200).json({
      categories: [
        {
          id: "clothing",
          name: "Одежда",
          slug: "odezhda",
          parent_id: null,
          level: 0,
          children: [
            {
              id: "mens-clothing",
              name: "Мужская одежда",
              slug: "muzhskaya-odezhda",
              parent_id: "clothing",
              level: 1,
              children: [
                {
                  id: "mens-jeans",
                  name: "Джинсы",
                  slug: "dzhinsy",
                  parent_id: "mens-clothing",
                  level: 2,
                  children: []
                },
                {
                  id: "mens-shirts",
                  name: "Рубашки",
                  slug: "rubashki",
                  parent_id: "mens-clothing",
                  level: 2,
                  children: []
                }
              ]
            },
            {
              id: "womens-clothing",
              name: "Женская одежда",
              slug: "zhenskaya-odezhda",
              parent_id: "clothing",
              level: 1,
              children: [
                {
                  id: "womens-dresses",
                  name: "Платья",
                  slug: "platya",
                  parent_id: "womens-clothing",
                  level: 2,
                  children: []
                },
                {
                  id: "womens-blouses",
                  name: "Блузки",
                  slug: "bluzki",
                  parent_id: "womens-clothing",
                  level: 2,
                  children: []
                }
              ]
            },
            {
              id: "kids-clothing",
              name: "Детская одежда",
              slug: "detskaya-odezhda",
              parent_id: "clothing",
              level: 1,
              children: []
            }
          ]
        },
        {
          id: "shoes",
          name: "Обувь",
          slug: "obuv",
          parent_id: null,
          level: 0,
          children: [
            {
              id: "mens-shoes",
              name: "Мужская обувь",
              slug: "muzhskaya-obuv",
              parent_id: "shoes",
              level: 1,
              children: [
                {
                  id: "mens-sneakers",
                  name: "Кроссовки",
                  slug: "krossovki",
                  parent_id: "mens-shoes",
                  level: 2,
                  children: []
                },
                {
                  id: "mens-shoes-formal",
                  name: "Туфли",
                  slug: "tufly",
                  parent_id: "mens-shoes",
                  level: 2,
                  children: []
                }
              ]
            },
            {
              id: "womens-shoes",
              name: "Женская обувь",
              slug: "zhenskaya-obuv",
              parent_id: "shoes",
              level: 1,
              children: [
                {
                  id: "womens-heels",
                  name: "Туфли на каблуке",
                  slug: "tufly-na-kabluke",
                  parent_id: "womens-shoes",
                  level: 2,
                  children: []
                }
              ]
            }
          ]
        }
      ]
    });
  }
}
