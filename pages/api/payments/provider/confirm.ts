import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  const token = String(req.body?.token || "");
  if (!token) return res.status(400).json({ error: "token required" });
  return res.status(200).json({ token, status: "succeeded" });
}


