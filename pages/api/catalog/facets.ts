import type { NextApiRequest, NextApiResponse } from "next";
import { proxyRequest, resolveCoreBaseUrl } from "../../../lib/proxy";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');

  await proxyRequest(req, res, resolveCoreBaseUrl(), 'catalog/facets', {
    allowedMethods: ['GET'],
    allowedQueryParams: ['category', 'q', 'brand', 'price_min', 'price_max', 'filters'],
  });
}
