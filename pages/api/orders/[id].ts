import type { NextApiRequest, NextApiResponse } from 'next';
import { proxyRequest, resolveCoreBaseUrl } from '../../../lib/proxy';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const orderId = Array.isArray(id) ? id[0] : id;
  if (!orderId) {
    res.status(400).json({ error: 'Order ID is required' });
    return;
  }

  await proxyRequest(req, res, resolveCoreBaseUrl(), `orders/${orderId}`, {
    allowedMethods: ['GET'],
    passThroughHeaders: ['authorization'],
    copyQuery: false,
  });
}


