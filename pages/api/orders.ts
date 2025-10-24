import type { NextApiRequest, NextApiResponse } from "next";
import { proxyRequest, resolveCoreBaseUrl } from "../lib/proxy";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await proxyRequest(req, res, resolveCoreBaseUrl(), 'orders', {
    allowedMethods: ['GET', 'POST'],
    passThroughHeaders: ['authorization'],
    setHeaders: { 'content-type': 'application/json' },
    onResponse: (upstream, response) => {
      const watermark = upstream.headers.get('x-next-updated-since');
      if (watermark) {
        response.setHeader('x-next-updated-since', watermark);
      }
    },
  });
}


