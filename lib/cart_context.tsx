import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Cart, readCart, writeCart, addToCart, removeFromCart, setQty } from "./cart";
import { ensureCartId } from "./cart_server";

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

  const value = useMemo<CartContextValue>(() => ({
    cart,
    add: ({ productId, title, qty = 1, price }) => setCart((c) => addToCart(c, { productId, title, qty, price })),
    remove: (productId) => setCart((c) => removeFromCart(c, productId)),
    update: (productId, qty) => setCart((c) => setQty(c, productId, qty)),
    clear: () => setCart({ items: [] }),
  }), [cart]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("CartProvider is required");
  return v;
}


