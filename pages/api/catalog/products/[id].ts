import type { NextApiRequest, NextApiResponse } from "next";
import { proxyRequest, resolveCoreBaseUrl } from "../../../../lib/proxy";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');

  const { id } = req.query;
  const productId = Array.isArray(id) ? id[0] : id;
  if (!productId) {
    res.status(400).json({ error: 'Product ID is required' });
    return;
  }

  await proxyRequest(req, res, resolveCoreBaseUrl(), `catalog/products/${productId}`, {
    allowedMethods: ['GET'],
    copyQuery: false,
  });
}
