import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  const token = `pt_${Math.random().toString(36).slice(2)}`;
  const amount = Number(req.body?.amount || 0);
  const return_url = String(req.body?.return_url || "/checkout");
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  return res.status(200).json({ token, redirect_url: `${base}/payments/provider/${token}?amount=${amount}&return_url=${encodeURIComponent(return_url)}` });
}


