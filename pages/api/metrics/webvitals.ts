import type { NextApiRequest, NextApiResponse } from "next";
import { forwardWebVitalToSentry, initSentry } from "../../../lib/monitoring";
import { persistWebVital } from "../../../lib/server/metrics-store";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const payload = req.body;
  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Некорректное тело запроса" });
  }

  const { name, value, id, label, ts } = payload as {
    name?: unknown;
    value?: unknown;
    id?: unknown;
    label?: unknown;
    ts?: unknown;
  };

  if (typeof name !== "string" || typeof id !== "string" || typeof value !== "number") {
    return res.status(400).json({ error: "Отсутствуют обязательные поля метрики" });
  }

  const timestamp = typeof ts === "number" ? ts : Date.now();
  const metric = { name, value, id, label: typeof label === "string" ? label : undefined, ts: timestamp };

  try {
    persistWebVital(metric);
    initSentry();
    forwardWebVitalToSentry(metric);
    return res.status(202).json({ status: "accepted" });
  } catch (error) {
    console.error("Не удалось сохранить web-vital", error);
    return res.status(500).json({ error: "Не удалось обработать метрику" });
  }
}

