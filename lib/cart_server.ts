import fetch from "cross-fetch";

// Browser-side: use Next.js API as прокси, server-side: hit CORE API directly if нужно в будущем

const isBrowser = typeof window !== "undefined";

export async function ensureCartId(): Promise<string> {
  try {
    if (isBrowser) {
      const existing = window.localStorage.getItem("sf_cart_id");
      if (existing) return existing;
    }
  } catch {}

  // Пытаемся создать корзину через наш прокси
  try {
    const url = isBrowser ? "/api/cart" : "http://localhost:3000/api/cart";
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" } });
    if (res.ok) {
      const json = (await res.json()) as any;
      const id: string | undefined = json?.id || json?.cart_id;
      if (id) {
        try { if (isBrowser) window.localStorage.setItem("sf_cart_id", id); } catch {}
        return id;
      }
    }
  } catch {}

  // Фолбэк: сгенерировать локальный id (до интеграции с сервером)
  const fallback = `cart_${Math.random().toString(36).slice(2)}_${Date.now()}`;
  try { if (isBrowser) window.localStorage.setItem("sf_cart_id", fallback); } catch {}
  return fallback;
}

export function getCartIdUnsafe(): string | null {
  try { return typeof window !== 'undefined' ? window.localStorage.getItem('sf_cart_id') : null } catch { return null }
}

export type ServerCartItem = { productId: string; title?: string; qty: number; price?: number };

export async function serverCartSyncItem(item: ServerCartItem): Promise<void> {
  const cartId = getCartIdUnsafe() || (await ensureCartId());
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart/items?cart_id=${encodeURIComponent(cartId)}`;
  await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(item) }).catch(() => {});
}

export async function serverCartDeleteItem(productId: string): Promise<void> {
  const cartId = getCartIdUnsafe() || (await ensureCartId());
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart/items?cart_id=${encodeURIComponent(cartId)}&product_id=${encodeURIComponent(productId)}`;
  await fetch(url, { method: 'DELETE' }).catch(() => {});
}

export async function serverCartLoad(): Promise<{ id: string; items: ServerCartItem[]; total: number } | null> {
  const cartId = getCartIdUnsafe();
  if (!cartId) return null;
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart?cart_id=${encodeURIComponent(cartId)}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as any;
  } catch { return null }
}

export async function mergeCartWithUser(userEmail: string): Promise<void> {
  const cartId = getCartIdUnsafe();
  const payload = { cart_id: cartId, user: userEmail };
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart/merge`;
  try { await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }); } catch {}
}

export async function applyPromo(code: string): Promise<{ code: string; discount: number }> {
  const cartId = getCartIdUnsafe();
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart/promo`;
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cart_id: cartId, code }) });
  if (!res.ok) throw new Error('promo_failed');
  const json = await res.json();
  return { code: String(json?.code || code), discount: Number(json?.discount || 0) };
}


