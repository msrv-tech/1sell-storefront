import type { NextApiRequest, NextApiResponse } from "next";
import { listCatalogProducts } from "../lib/api";

export default async function handler(_req: NextApiRequest, res: NextApiResponse) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const prods = await listCatalogProducts({ page: 1, pageSize: 100 });
  const urls = [
    `${site}/`,
    `${site}/account`,
    `${site}/checkout`,
    `${site}/orders`,
    ...prods.map((p) => `${site}/product/${p.id || p.external_id || ""}`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((u) => `  <url><loc>${u}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`) 
  .join("\n")}
</urlset>`;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=600, s-maxage=1800");
  res.status(200).send(body);
}


