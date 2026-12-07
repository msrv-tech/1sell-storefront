import { withStore } from '../../../../../lib/server/store-api'

export default withStore(async (req, res, store) => {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Product ID is required' });
  }

  const base = store.coreBase("http://localhost:8080/");
  const coreBase = base.endsWith("/") ? base : base + "/";

  const url = new URL(`catalog/products/${id}/reviews`, coreBase);

  // Добавляем параметры запроса
  const { cursor, limit } = req.query;
  if (cursor && typeof cursor === 'string') {
    url.searchParams.set('cursor', cursor);
  }
  if (limit && typeof limit === 'string') {
    url.searchParams.set('limit', limit);
  }

  try {
    const upstream = await store.fetchCore(url.toString(), {
      headers: { accept: "application/json" }
    });

    if (upstream.status === 404) {
      return res.status(404).json({ error: 'Reviews not found for this product' });
    }

    if (!upstream.ok) {
      throw new Error(`Upstream error: ${upstream.status}`);
    }

    const data = await upstream.json();
    
    // Устанавливаем кэш на 60 секунд согласно требованиям
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300');
    res.status(200).json(data);
  } catch (error) {
    console.error(`Reviews API error for product ID ${id}:`, error);

    res.status(503).json({
      error: 'Reviews service unavailable',
      message: 'Unable to fetch reviews from core API'
    });
  }
}, { publicData: true })
