import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  const { payment_intent } = req.body || {};
  if (!payment_intent) return res.status(400).json({ error: "payment_intent required" });
  return res.status(200).json({ payment_intent, status: "succeeded" });
}


