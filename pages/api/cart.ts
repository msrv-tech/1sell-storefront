import type { NextApiRequest, NextApiResponse } from "next";

type CartItem = { productId: string; title: string; qty: number; price?: number };
type Cart = { id: string; items: CartItem[]; total: number };

function getStore(): Map<string, Cart> {
  const g: any = globalThis as any;
  if (!g.__sfCartStore) g.__sfCartStore = new Map<string, Cart>();
  return g.__sfCartStore as Map<string, Cart>;
}

function recalc(cart: Cart): Cart {
  const total = cart.items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
  cart.total = total;
  return cart;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const store = getStore();
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    const id = `c_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    const cart: Cart = { id, items: [], total: 0 };
    store.set(id, cart);
    return res.status(201).json(cart);
  }

  if (req.method === 'GET') {
    const id = String(req.query.cart_id || '');
    if (!id) return res.status(400).json({ error: 'cart_id required' });
    const cart = store.get(id) || { id, items: [], total: 0 };
    store.set(id, recalc(cart));
    return res.status(200).json(cart);
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).end('Method Not Allowed');
}


