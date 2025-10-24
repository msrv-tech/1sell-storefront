import type { NextApiRequest, NextApiResponse } from "next";
import { proxyRequest, resolveCoreBaseUrl } from "../../../lib/proxy";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await proxyRequest(req, res, resolveCoreBaseUrl(), 'catalog/offers', {
    allowedMethods: ['GET'],
    onResponse: (upstream, response) => {
      if (upstream.ok) {
        response.setHeader('cache-control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=120');
      }
    },
  });
}


