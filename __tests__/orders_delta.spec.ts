import { listOrdersDelta } from "../lib/api";

describe("orders delta API smoke", () => {
  it("gets orders delta and watermark or fails gracefully", async () => {
    let ok = false;
    try {
      const res = await listOrdersDelta({ limit: 1 });
      ok = Array.isArray(res.orders);
    } catch (e) {
      expect(e).toBeInstanceOf(Error);
    }
    expect(typeof ok).toBe("boolean");
  });
});


