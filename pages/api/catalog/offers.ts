import { withStore } from '../../../lib/server/store-api'

export default withStore(async (req, res, store) => {
  const base = store.coreBase("http://localhost:8080/");
  const coreBase = base.endsWith("/") ? base : base + "/";
  const url = new URL("catalog/offers", coreBase);
  for (const [k, v] of Object.entries(req.query)) {
    if (typeof v === "string") url.searchParams.set(k, v);
  }
  try {
    const upstream = await store.fetchCore(url.toString(), { headers: { accept: "application/json" } });
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader("content-type", upstream.headers.get("content-type") || "application/json");
    if (upstream.ok) {
      res.setHeader("cache-control", "public, max-age=30, s-maxage=60, stale-while-revalidate=120");
    }
    res.send(text);
  } catch (e: any) {
    res.status(502).json({ error: "Bad Gateway", message: String(e?.message || e) });
  }
}, { publicData: true })
