import type { NextApiRequest, NextApiResponse } from 'next';

export async function proxyRequest(
  req: NextApiRequest,
  res: NextApiResponse,
  baseUrl: string,
  upstreamPath: string,
  options: {
    passThroughHeaders?: string[];
    setHeaders?: Record<string, string | undefined>;
  } = {}
): Promise<void> {
  const { passThroughHeaders = [], setHeaders = {} } = options;
  
  const url = new URL(upstreamPath, baseUrl);
  
  // Копируем query параметры
  Object.entries(req.query).forEach(([key, value]) => {
    if (typeof value === 'string') {
      url.searchParams.set(key, value);
    } else if (Array.isArray(value)) {
      value.forEach(v => url.searchParams.append(key, String(v)));
    }
  });

  const headers: HeadersInit = {
    'accept': 'application/json',
    'user-agent': '1sell-storefront/1.0',
  };

  // Копируем заголовки
  passThroughHeaders.forEach(headerName => {
    const value = req.headers[headerName.toLowerCase()];
    if (value) {
      headers[headerName] = Array.isArray(value) ? value[0] : value;
    }
  });

  // Устанавливаем дополнительные заголовки
  Object.entries(setHeaders).forEach(([key, value]) => {
    if (value) {
      headers[key] = value;
    }
  });

  try {
    const response = await fetch(url.toString(), {
      method: req.method,
      headers,
      body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
    });

    // Копируем статус
    res.status(response.status);

    // Копируем заголовки
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== 'transfer-encoding') {
        res.setHeader(key, value);
      }
    });

    // Копируем тело ответа
    const text = await response.text();
    res.end(text);
  } catch (error) {
    console.error('Proxy request failed:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
