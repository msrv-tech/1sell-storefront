import type { NextApiRequest, NextApiResponse } from "next";
import { listAddresses, addAddress, removeAddress, setDefaultAddress } from "../../../lib/account_store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json(listAddresses());
  if (req.method === 'POST') return res.status(201).json(addAddress(req.body));
  if (req.method === 'DELETE') { removeAddress(String(req.query.id || '')); return res.status(204).end(); }
  if (req.method === 'PATCH') { setDefaultAddress(String(req.query.id || '')); return res.status(204).end(); }
  res.setHeader('Allow', 'GET,POST,DELETE,PATCH');
  return res.status(405).json({ error: 'Method Not Allowed' });
}


