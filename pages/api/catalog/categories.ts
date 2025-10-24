import type { NextApiRequest, NextApiResponse } from "next";
import { proxyRequest, resolveCoreBaseUrl } from "../../../lib/proxy";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=1800');

  await proxyRequest(req, res, resolveCoreBaseUrl(), 'catalog/categories', {
    allowedMethods: ['GET'],
  });
}
