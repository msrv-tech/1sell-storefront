import { applyPromo } from "../lib/cart_server";
import fetch from 'cross-fetch';

jest.mock('cross-fetch', () => jest.fn());

describe("applyPromo", () => {
  afterEach(() => {
    (fetch as unknown as jest.Mock).mockReset();
  });

  it("returns discount for valid code", async () => {
    (fetch as unknown as jest.Mock).mockResolvedValue({ ok: true, json: async () => ({ code: "SALE10", discount: 10 }) });
    const res = await applyPromo("sale10");
    expect(res).toEqual({ code: "SALE10", discount: 10 });
  });

  it("throws on failed response", async () => {
    (fetch as unknown as jest.Mock).mockResolvedValue({ ok: false, json: async () => ({}) });
    await expect(applyPromo("BAD")).rejects.toThrow();
  });
});


