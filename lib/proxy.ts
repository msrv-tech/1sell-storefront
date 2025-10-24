import type { NextApiRequest, NextApiResponse } from 'next';

export interface ProxyRequestOptions {
  passThroughHeaders?: string[];
  setHeaders?: Record<string, string | undefined>;
  copyQuery?: boolean;
  allowedQueryParams?: string[];
  transformUrl?: (url: URL, req: NextApiRequest) => void;
  allowedMethods?: string[];
  onResponse?: (upstream: Response, res: NextApiResponse) => void | Promise<void>;
}

/**
 * Универсальный помощник для проксирования запросов в Core API
 */
export async function proxyRequest(
  req: NextApiRequest,
  res: NextApiResponse,
  baseUrl: string,
  upstreamPath: string,
  options: ProxyRequestOptions = {},
): Promise<void> {
  const {
    passThroughHeaders = [],
    setHeaders = {},
    copyQuery = true,
    allowedQueryParams,
    transformUrl,
    allowedMethods,
    onResponse,
  } = options;

  if (allowedMethods && req.method && !allowedMethods.includes(req.method)) {
    res.setHeader('Allow', allowedMethods);
    res.status(405).end(`Method ${req.method} Not Allowed`);
    return;
  }

  const url = new URL(upstreamPath, baseUrl);

  if (copyQuery) {
    const allowList = allowedQueryParams ? new Set(allowedQueryParams.map(k => k.toLowerCase())) : null;
    Object.entries(req.query).forEach(([key, value]) => {
      const normalizedKey = key.toLowerCase();
      if (allowList && !allowList.has(normalizedKey)) {
        return;
      }

      if (typeof value === 'string') {
        url.searchParams.set(key, value);
      } else if (Array.isArray(value)) {
        value.forEach(v => url.searchParams.append(key, String(v)));
      }
    });
  }

  if (transformUrl) {
    transformUrl(url, req);
  }

  const headers: HeadersInit = {
    'accept': 'application/json',
    'user-agent': '1sell-storefront/1.0',
  };

  passThroughHeaders.forEach(headerName => {
    const lowerName = headerName.toLowerCase();
    const value = req.headers[lowerName];
    if (value) {
      headers[headerName] = Array.isArray(value) ? value[0] : value;
    }
  });

  Object.entries(setHeaders).forEach(([key, value]) => {
    if (value) {
      headers[key] = value;
    }
  });

  try {
    const response = await fetch(url.toString(), {
      method: req.method,
      headers,
      body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body ?? {}) : undefined,
    });

    if (onResponse) {
      await onResponse(response, res);
      if (res.writableEnded) {
        return;
      }
    }

    res.status(response.status);

    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== 'transfer-encoding') {
        res.setHeader(key, value);
      }
    });

    const text = await response.text();
    res.end(text);
  } catch (error) {
    console.error('Proxy request failed:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Возвращает базовый адрес Core API с завершающим слэшем
 */
export function resolveCoreBaseUrl(): string {
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || 'http://localhost:8080/';
  return base.endsWith('/') ? base : `${base}/`;
}
