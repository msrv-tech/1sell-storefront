import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=600");
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  res.status(200).send(`User-agent: *
Allow: /
Sitemap: ${base.replace(/\/$/, "")}/sitemap.xml
`);
}


