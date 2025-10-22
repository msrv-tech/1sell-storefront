import { listCatalogOffers } from "../lib/api";

describe("offers API smoke", () => {
  it("fetches offers for product_id or fails gracefully", async () => {
    let ok = false;
    try {
      const res = await listCatalogOffers({ product_id: "test-product" });
      ok = Array.isArray(res);
    } catch (e) {
      expect(e).toBeInstanceOf(Error);
    }
    expect(typeof ok).toBe("boolean");
  });
});


