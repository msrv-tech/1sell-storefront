import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const base = process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080/";
  const coreBase = base.endsWith("/") ? base : base + "/";
  const url = new URL("orders", coreBase); // preserve base path (/api/v1/)
  try {
    const upstream = await fetch(url.toString(), {
      method: req.method,
      headers: { "content-type": "application/json", accept: "application/json" },
      body: req.method === "POST" ? JSON.stringify(req.body || {}) : undefined,
    });
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader("content-type", upstream.headers.get("content-type") || "application/json");
    const watermark = upstream.headers.get("x-next-updated-since");
    if (watermark) res.setHeader("x-next-updated-since", watermark);
    res.send(text);
  } catch (e: any) {
    res.status(502).json({ error: "Bad Gateway", message: String(e?.message || e) });
  }
}


