import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  const amount = (req.body && typeof req.body.amount === "number" ? req.body.amount : 0) as number;
  const pid = `pi_stub_${Date.now()}`;
  return res.status(200).json({
    amount,
    currency: "RUB",
    payment_intent: pid,
    client_secret: `${pid}_secret_123`,
  });
}


