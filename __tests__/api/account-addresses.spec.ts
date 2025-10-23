import { createMocks } from 'node-mocks-http';
import type { NextApiRequest, NextApiResponse } from 'next';
import handler from '../../pages/api/account/addresses';
import fetch from 'cross-fetch';
import { __resetDevAccountStore } from '../../lib/account_store';

jest.mock('cross-fetch', () => jest.fn());

const mockFetch = fetch as unknown as jest.Mock;

describe('/api/account/addresses', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    __resetDevAccountStore();
    delete process.env.NEXT_PUBLIC_CORE_API_BASE_URL;
  });

  afterEach(() => {
    delete process.env.CORE_API_BASE_URL;
  });

  it('GET проксируется в Core API и возвращает список адресов', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({
      status: 200,
      text: async () => JSON.stringify([
        { id: 'adr1', line1: 'ул. Пушкина', city: 'Москва', country: 'RU', is_default: true },
      ]),
    } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'GET',
      headers: { authorization: 'Bearer token123' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/addresses',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer token123' }),
      })
    );
    expect(res._getStatusCode()).toBe(200);
    expect(JSON.parse(res._getData())).toEqual([
      { id: 'adr1', line1: 'ул. Пушкина', city: 'Москва', country: 'RU', is_default: true },
    ]);
  });

  it('POST проксирует тело запроса и возвращает ответ Core API', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({
      status: 201,
      text: async () => JSON.stringify({
        id: 'adr2',
        line1: 'Невский проспект',
        city: 'Санкт-Петербург',
        country: 'RU',
        is_default: false,
      }),
    } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST',
      body: { line1: 'Невский проспект', city: 'Санкт-Петербург', country: 'RU' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/addresses',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ line1: 'Невский проспект', city: 'Санкт-Петербург', country: 'RU' }),
      })
    );
    expect(res._getStatusCode()).toBe(201);
    expect(JSON.parse(res._getData())).toEqual({
      id: 'adr2',
      line1: 'Невский проспект',
      city: 'Санкт-Петербург',
      country: 'RU',
      is_default: false,
    });
  });

  it('PATCH требует id и проксирует установку адреса по умолчанию', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({ status: 204, text: async () => '' } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'PATCH',
      query: { id: 'adr42' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/addresses/adr42',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ is_default: true }),
      })
    );
    expect(res._getStatusCode()).toBe(204);
  });

  it('PATCH без id возвращает 400', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'PATCH',
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(400);
    expect(JSON.parse(res._getData())).toEqual({ error: 'id_required', message: 'Параметр id обязателен' });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('DELETE проксируется и возвращает статус Core API', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({ status: 204, text: async () => '' } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'DELETE',
      query: { id: 'adr77' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/addresses/adr77',
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(res._getStatusCode()).toBe(204);
  });

  it('возвращает ошибку Core API как есть', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({
      status: 422,
      text: async () => JSON.stringify({ error: 'validation_failed', message: 'Некорректный адрес' }),
    } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST',
      body: { line1: '', city: '', country: '' },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(422);
    expect(JSON.parse(res._getData())).toEqual({ error: 'validation_failed', message: 'Некорректный адрес' });
  });

  it('в dev-режиме использует локальный стор и не требует CORE_API_BASE_URL', async () => {
    const { req: postReq, res: postRes } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST',
      body: { line1: 'Тестовая', city: 'Казань', country: 'RU', is_default: true },
    });

    await handler(postReq, postRes);

    expect(postRes._getStatusCode()).toBe(201);
    const created = JSON.parse(postRes._getData());
    expect(created).toMatchObject({ line1: 'Тестовая', is_default: true });

    const { req: listReq, res: listRes } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'GET',
    });

    await handler(listReq, listRes);

    expect(listRes._getStatusCode()).toBe(200);
    expect(JSON.parse(listRes._getData())).toHaveLength(1);
  });
});
