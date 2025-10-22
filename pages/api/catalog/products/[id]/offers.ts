import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');

  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080/";
  const coreBase = base.endsWith("/") ? base : base + "/";

  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Product ID is required' });
  }

  try {
    const upstream = await fetch(`${coreBase}catalog/products/${id}/offers`, {
      headers: { accept: "application/json" }
    });

    if (!upstream.ok) {
      if (upstream.status === 404) {
        return res.status(404).json({ error: 'Product offers not found' });
      }
      throw new Error(`Upstream error: ${upstream.status}`);
    }

    const data = await upstream.json();
    res.status(200).json(data);
  } catch (error) {
    console.error('Product offers API error:', error);

    res.status(503).json({
      error: 'Product offers service unavailable',
      message: 'Unable to fetch product offers from core API'
    });
  }
}
