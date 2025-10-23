import type { NextApiRequest, NextApiResponse } from 'next';
import fetch from 'cross-fetch';
import {
  devAddMethod,
  devListMethods,
  devRemoveMethod,
  devSetDefaultMethod,
} from '../../../lib/account_store';

function buildHeaders(req: NextApiRequest, includeJson: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }

  if (req.headers.authorization) {
    headers.Authorization = String(req.headers.authorization);
  }

  return headers;
}

async function forwardResponse(upstream: Response, res: NextApiResponse) {
  const status = upstream.status;
  const text = await upstream.text();

  if (!text) {
    res.status(status).end();
    return;
  }

  try {
    res.status(status).json(JSON.parse(text));
  } catch {
    res.status(status).send(text);
  }
}

async function handleWithCore(req: NextApiRequest, res: NextApiResponse, base: string) {
  const trimmedBase = base.replace(/\/$/, '');
  const collectionUrl = `${trimmedBase}/account/payment_methods`;

  if (req.method === 'GET') {
    const upstream = await fetch(collectionUrl, {
      method: 'GET',
      headers: buildHeaders(req, false),
    });
    await forwardResponse(upstream, res);
    return;
  }

  if (req.method === 'POST') {
    const upstream = await fetch(collectionUrl, {
      method: 'POST',
      headers: buildHeaders(req, true),
      body: JSON.stringify(req.body ?? {}),
    });
    await forwardResponse(upstream, res);
    return;
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'id_required', message: 'Параметр id обязателен' });
      return;
    }

    const upstream = await fetch(`${collectionUrl}/${id}`, {
      method: 'DELETE',
      headers: buildHeaders(req, false),
    });
    await forwardResponse(upstream, res);
    return;
  }

  if (req.method === 'PATCH') {
    const id = String(req.query.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'id_required', message: 'Параметр id обязателен' });
      return;
    }

    const upstream = await fetch(`${collectionUrl}/${id}`, {
      method: 'PATCH',
      headers: buildHeaders(req, true),
      body: JSON.stringify({ is_default: true }),
    });
    await forwardResponse(upstream, res);
    return;
  }
}

function handleInDev(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    return res.status(200).json(devListMethods());
  }

  if (req.method === 'POST') {
    const created = devAddMethod(req.body ?? {});
    return res.status(201).json(created);
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'id_required', message: 'Параметр id обязателен' });
    }
    devRemoveMethod(id);
    return res.status(204).end();
  }

  if (req.method === 'PATCH') {
    const id = String(req.query.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'id_required', message: 'Параметр id обязателен' });
    }
    devSetDefaultMethod(id);
    return res.status(204).end();
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Allow', 'GET,POST,DELETE,PATCH');

  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || '';

  try {
    if (!base) {
      const devResponse = handleInDev(req, res);
      if (devResponse !== undefined) {
        return devResponse;
      }
    } else {
      await handleWithCore(req, res, base);
      return;
    }
  } catch (error) {
    console.error('Payment methods API proxy error:', error);
    return res.status(502).json({ error: 'upstream_failed', message: 'Core API недоступен' });
  }

  return res.status(405).json({ error: 'method_not_allowed' });
}
