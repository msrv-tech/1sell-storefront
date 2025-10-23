import { createMocks } from 'node-mocks-http';
import type { NextApiRequest, NextApiResponse } from 'next';
import handler from '../../pages/api/account/payment_methods';
import fetch from 'cross-fetch';
import { __resetDevAccountStore } from '../../lib/account_store';

jest.mock('cross-fetch', () => jest.fn());

const mockFetch = fetch as unknown as jest.Mock;

describe('/api/account/payment_methods', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    __resetDevAccountStore();
    delete process.env.NEXT_PUBLIC_CORE_API_BASE_URL;
  });

  afterEach(() => {
    delete process.env.CORE_API_BASE_URL;
  });

  it('GET проксируется и возвращает методы оплаты', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({
      status: 200,
      text: async () => JSON.stringify([
        { id: 'pm1', type: 'card', last4: '4242', is_default: true, status: 'active' },
      ]),
    } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'GET',
      headers: { authorization: 'Bearer auth' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/payment_methods',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer auth' }),
      })
    );
    expect(res._getStatusCode()).toBe(200);
    expect(JSON.parse(res._getData())).toEqual([
      { id: 'pm1', type: 'card', last4: '4242', is_default: true, status: 'active' },
    ]);
  });

  it('POST создаёт платёжный метод через Core API', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({
      status: 201,
      text: async () => JSON.stringify({ id: 'pm2', type: 'card', last4: '1111', is_default: false }),
    } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST',
      body: { type: 'card', last4: '1111' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/payment_methods',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ type: 'card', last4: '1111' }),
      })
    );
    expect(res._getStatusCode()).toBe(201);
    expect(JSON.parse(res._getData())).toEqual({ id: 'pm2', type: 'card', last4: '1111', is_default: false });
  });

  it('PATCH устанавливает метод по умолчанию', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({ status: 204, text: async () => '' } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'PATCH',
      query: { id: 'pm5' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/payment_methods/pm5',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ is_default: true }),
      })
    );
    expect(res._getStatusCode()).toBe(204);
  });

  it('DELETE удаляет метод через Core API', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({ status: 204, text: async () => '' } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'DELETE',
      query: { id: 'pm9' },
    });

    await handler(req, res);

    expect(mockFetch).toHaveBeenCalledWith(
      'http://core.test/api/v1/account/payment_methods/pm9',
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(res._getStatusCode()).toBe(204);
  });

  it('DELETE без id возвращает 400', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'DELETE',
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(400);
    expect(JSON.parse(res._getData())).toEqual({ error: 'id_required', message: 'Параметр id обязателен' });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('проксирует ошибки Core API', async () => {
    process.env.CORE_API_BASE_URL = 'http://core.test/api/v1';

    mockFetch.mockResolvedValue({
      status: 409,
      text: async () => JSON.stringify({ error: 'conflict', message: 'Метод уже существует' }),
    } as any);

    const { req, res } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST',
      body: { type: 'card', last4: '1111' },
    });

    await handler(req, res);

    expect(res._getStatusCode()).toBe(409);
    expect(JSON.parse(res._getData())).toEqual({ error: 'conflict', message: 'Метод уже существует' });
  });

  it('в dev-режиме позволяет добавлять и читать методы без Core API', async () => {
    const { req: postReq, res: postRes } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'POST',
      body: { type: 'card', last4: '9090', is_default: true },
    });

    await handler(postReq, postRes);
    expect(postRes._getStatusCode()).toBe(201);

    const created = JSON.parse(postRes._getData());
    expect(created).toMatchObject({ last4: '9090', is_default: true });

    const { req: listReq, res: listRes } = createMocks<NextApiRequest, NextApiResponse>({
      method: 'GET',
    });

    await handler(listReq, listRes);

    expect(listRes._getStatusCode()).toBe(200);
    expect(JSON.parse(listRes._getData())).toHaveLength(1);
  });
});
