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
    
    // Fallback для демо - плоская структура категорий (будет преобразована в дерево на фронтенде)
    res.status(200).json([
      {
        id: "clothing",
        code: "clothing",
        title: "Одежда",
        description: "Вся одежда для мужчин, женщин и детей",
        parent_id: null,
        level: 0,
        path: "clothing"
      },
      {
        id: "mens-clothing",
        code: "mens-clothing",
        title: "Мужская одежда",
        description: "Одежда для мужчин",
        parent_id: "clothing",
        level: 1,
        path: "clothing/mens-clothing"
      },
      {
        id: "mens-jeans",
        code: "mens-jeans",
        title: "Джинсы",
        description: "Мужские джинсы",
        parent_id: "mens-clothing",
        level: 2,
        path: "clothing/mens-clothing/mens-jeans"
      },
      {
        id: "mens-shirts",
        code: "mens-shirts",
        title: "Рубашки",
        description: "Мужские рубашки",
        parent_id: "mens-clothing",
        level: 2,
        path: "clothing/mens-clothing/mens-shirts"
      },
      {
        id: "womens-clothing",
        code: "womens-clothing",
        title: "Женская одежда",
        description: "Одежда для женщин",
        parent_id: "clothing",
        level: 1,
        path: "clothing/womens-clothing"
      },
      {
        id: "womens-dresses",
        code: "womens-dresses",
        title: "Платья",
        description: "Женские платья",
        parent_id: "womens-clothing",
        level: 2,
        path: "clothing/womens-clothing/womens-dresses"
      },
      {
        id: "womens-blouses",
        code: "womens-blouses",
        title: "Блузки",
        description: "Женские блузки",
        parent_id: "womens-clothing",
        level: 2,
        path: "clothing/womens-clothing/womens-blouses"
      },
      {
        id: "kids-clothing",
        code: "kids-clothing",
        title: "Детская одежда",
        description: "Одежда для детей",
        parent_id: "clothing",
        level: 1,
        path: "clothing/kids-clothing"
      },
      {
        id: "shoes",
        code: "shoes",
        title: "Обувь",
        description: "Обувь для всех возрастов",
        parent_id: null,
        level: 0,
        path: "shoes"
      },
      {
        id: "mens-shoes",
        code: "mens-shoes",
        title: "Мужская обувь",
        description: "Обувь для мужчин",
        parent_id: "shoes",
        level: 1,
        path: "shoes/mens-shoes"
      },
      {
        id: "mens-sneakers",
        code: "mens-sneakers",
        title: "Кроссовки",
        description: "Мужские кроссовки",
        parent_id: "mens-shoes",
        level: 2,
        path: "shoes/mens-shoes/mens-sneakers"
      },
      {
        id: "mens-shoes-formal",
        code: "mens-shoes-formal",
        title: "Туфли",
        description: "Мужские туфли",
        parent_id: "mens-shoes",
        level: 2,
        path: "shoes/mens-shoes/mens-shoes-formal"
      },
      {
        id: "womens-shoes",
        code: "womens-shoes",
        title: "Женская обувь",
        description: "Обувь для женщин",
        parent_id: "shoes",
        level: 1,
        path: "shoes/womens-shoes"
      },
      {
        id: "womens-heels",
        code: "womens-heels",
        title: "Туфли на каблуке",
        description: "Женские туфли на каблуке",
        parent_id: "womens-shoes",
        level: 2,
        path: "shoes/womens-shoes/womens-heels"
      }
    ]);
  }
}
