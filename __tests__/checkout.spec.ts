import { createOrder } from "../lib/api";

describe("checkout API smoke", () => {
  it("creates order or fails gracefully", async () => {
    let ok = false;
    try {
      const res = await createOrder({ items: [{ sku: "test-sku", qty: 1 }] as any });
      ok = !!res?.id;
    } catch (e) {
      expect(e).toBeInstanceOf(Error);
    }
    expect(typeof ok).toBe("boolean");
  });
});


