export type CartItem = {
  productId: string;
  title: string;
  qty: number;
};

export type Cart = {
  items: CartItem[];
};

const STORAGE_KEY = "sf_cart_v1";

export function readCart(): Cart {
  if (typeof window === "undefined") return { items: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [] };
    const parsed = JSON.parse(raw) as Cart;
    if (!parsed || !Array.isArray(parsed.items)) return { items: [] };
    return { items: parsed.items.filter((i) => i && i.productId) };
  } catch {
    return { items: [] };
  }
}

export function writeCart(cart: Cart): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

export function addToCart(cart: Cart, item: CartItem): Cart {
  const existing = cart.items.find((i) => i.productId === item.productId);
  if (existing) {
    existing.qty += item.qty;
    return { items: [...cart.items] };
  }
  return { items: [...cart.items, item] };
}

export function removeFromCart(cart: Cart, productId: string): Cart {
  return { items: cart.items.filter((i) => i.productId !== productId) };
}

export function setQty(cart: Cart, productId: string, qty: number): Cart {
  return {
    items: cart.items.map((i) => (i.productId === productId ? { ...i, qty } : i)),
  };
}

export function clearCart(): void {
  writeCart({ items: [] });
}


