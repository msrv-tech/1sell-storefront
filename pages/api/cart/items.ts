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
  const id = String(req.query.cart_id || '');
  if (!id) return res.status(400).json({ error: 'cart_id required' });
  const cart = store.get(id) || { id, items: [], total: 0 };

  if (req.method === 'GET') {
    return res.status(200).json(cart.items);
  }

  if (req.method === 'POST') {
    const body = req.body as Partial<CartItem>;
    if (!body?.productId || !Number.isFinite(body?.qty)) return res.status(400).json({ error: 'productId and qty required' });
    const existing = cart.items.find(i => i.productId === body.productId);
    if (existing) {
      existing.qty = Math.max(1, Math.min(999, Math.floor((body.qty as number))));
      if (typeof body.price === 'number') existing.price = body.price;
      if (body.title) existing.title = body.title;
    } else {
      cart.items.push({ productId: body.productId, title: body.title || body.productId, qty: Math.max(1, Math.min(999, Math.floor((body.qty as number)))), price: typeof body.price === 'number' ? body.price : undefined });
    }
    store.set(id, recalc(cart));
    return res.status(201).json(cart);
  }

  if (req.method === 'DELETE') {
    const pid = String(req.query.product_id || '');
    if (!pid) return res.status(400).json({ error: 'product_id required' });
    cart.items = cart.items.filter(i => i.productId !== pid);
    store.set(id, recalc(cart));
    return res.status(200).json(cart);
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).end('Method Not Allowed');
}


