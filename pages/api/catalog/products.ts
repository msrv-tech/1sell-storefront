import type { NextApiRequest, NextApiResponse } from "next";
import { proxyRequest, resolveCoreBaseUrl } from "../../../lib/proxy";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await proxyRequest(req, res, resolveCoreBaseUrl(), 'catalog/products', {
    allowedMethods: ['GET'],
    copyQuery: false,
    transformUrl: (url, request) => {
      const allowed = new Set(["category", "q", "page", "pageSize", "sort", "price_min", "price_max", "ids"]);
      Object.entries(request.query).forEach(([key, value]) => {
        if (typeof value !== 'string') {
          return;
        }

        if (allowed.has(key)) {
          url.searchParams.set(key, value);
          return;
        }

        if (key.startsWith('filter_')) {
          const filterName = key.replace('filter_', '');
          url.searchParams.set(filterName, value);
        }
      });

      const filtersParam = request.query.filters;
      if (typeof filtersParam === 'string') {
        url.searchParams.set('filters', filtersParam);
      }
    },
    onResponse: (upstream, response) => {
      if (upstream.ok) {
        response.setHeader('cache-control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=120');
      }
    },
  });
}


