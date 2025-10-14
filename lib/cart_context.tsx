import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Cart, readCart, writeCart, addToCart, removeFromCart, setQty } from "./cart";
import { ensureCartId, serverCartDeleteItem, serverCartLoad, serverCartSyncItem } from "./cart_server";

type CartContextValue = {
  cart: Cart;
  add: (p: { productId: string; title: string; qty?: number; price?: number }) => void;
  remove: (productId: string) => void;
  update: (productId: string, qty: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>({ items: [] });
  useEffect(() => { setCart(readCart()); }, []);
  useEffect(() => { void ensureCartId(); }, []);
  useEffect(() => { writeCart(cart); }, [cart]);
  useEffect(() => { (async () => {
    const serverCart = await serverCartLoad();
    if (serverCart && serverCart.items.length > 0) {
      // не замещаем локальную корзину, только подтягиваем цены, если их нет
      setCart((c) => {
        const merged = c.items.map((i) => {
          const srv = serverCart.items.find(s => s.productId === i.productId);
          return srv && typeof srv.price === 'number' && i.price == null ? { ...i, price: srv.price } : i;
        });
        return { items: merged, total: merged.reduce((s, i) => s + (i.price || 0) * i.qty, 0) };
      });
    }
  })(); }, []);

  const value = useMemo<CartContextValue>(() => ({
    cart,
    add: ({ productId, title, qty = 1, price }) => setCart((c) => {
      const next = addToCart(c, { productId, title, qty, price });
      void serverCartSyncItem({ productId, title, qty: next.items.find(i=>i.productId===productId)?.qty || qty, price });
      return next;
    }),
    remove: (productId) => setCart((c) => {
      const next = removeFromCart(c, productId);
      void serverCartDeleteItem(productId);
      return next;
    }),
    update: (productId, qty) => setCart((c) => {
      const next = setQty(c, productId, qty);
      const item = next.items.find(i=>i.productId===productId);
      if (item) void serverCartSyncItem({ productId, title: item.title, qty: item.qty, price: item.price });
      return next;
    }),
    clear: () => setCart({ items: [] }),
  }), [cart]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("CartProvider is required");
  return v;
}


