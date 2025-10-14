import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Заглушка прокси: если CORE API есть — можно прокинуть туда
  // Пока — создаём фальшивый cart_id и возвращаем
  if (req.method === 'POST') {
    const id = `c_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    res.setHeader('Cache-Control', 'no-store');
    return res.status(201).json({ id });
  }
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true });
  }
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).end('Method Not Allowed');
}


