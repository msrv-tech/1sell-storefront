import { withRetry } from '../lib/retry-utils';

describe('withRetry', () => {
  it('не повторяет попытку при ошибке клиента', async () => {
    const fn = jest.fn().mockRejectedValueOnce({ status: 404 });

    await expect(withRetry(fn, { maxRetries: 2, baseDelay: 0, maxDelay: 0 })).rejects.toEqual({ status: 404 });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('повторяет попытку при сетевой ошибке и завершается успешно', async () => {
    const networkError = new TypeError('Failed to fetch');
    const fn = jest
      .fn()
      .mockRejectedValueOnce(networkError)
      .mockResolvedValueOnce('ok');

    await expect(withRetry(fn as unknown as () => Promise<string>, { maxRetries: 2, baseDelay: 0, maxDelay: 0 })).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('исчерпывает лимит повторов при ошибке сервера', async () => {
    const serverError = { status: 503 };
    const fn = jest.fn().mockRejectedValue(serverError);

    await expect(withRetry(fn, { maxRetries: 1, baseDelay: 0, maxDelay: 0 })).rejects.toEqual(serverError);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
