import fetch from "cross-fetch";

const isBrowser = typeof window !== "undefined";

// Получаем базовый URL Core API
const getCoreApiBase = () => {
  return process.env.CORE_API_BASE_URL || process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080/";
};

// Получаем токен аутентификации
const getAuthToken = (): string | null => {
  try {
    if (isBrowser) {
      const session = localStorage.getItem('sf_session_v1');
      if (session) {
        const parsed = JSON.parse(session);
        return parsed.token || null;
      }
    }
    return null;
  } catch {
    return null;
  }
};

// Получаем ID корзины
const getCartId = (): string | null => {
  try {
    if (isBrowser) {
      return localStorage.getItem('sf_cart_id');
    }
    return null;
  } catch {
    return null;
  }
};

// Сохраняем ID корзины
const setCartId = (cartId: string): void => {
  try {
    if (isBrowser) {
      localStorage.setItem('sf_cart_id', cartId);
    }
  } catch {}
};

export type ServerCartItem = { productId: string; title?: string; qty: number; price?: number };

export class CartError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number
  ) {
    super(message);
    this.name = 'CartError';
  }
}

export async function serverCartSyncItem(item: ServerCartItem): Promise<void> {
  const coreApiBase = getCoreApiBase();
  const authToken = getAuthToken();
  const cartId = getCartId();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Idempotency-Key': `item_${item.productId}_${Date.now()}`
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const body: any = {
    offer_id: item.productId,
    qty: item.qty,
  };

  if (cartId) {
    body.cart_id = cartId;
  }

  try {
    const res = await fetch(`${coreApiBase}/api/cart/items`, { 
      method: 'POST', 
      headers,
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw new Error(errorBody.message || 'Failed to sync cart item');
    }

    const data = await res.json();
    if (data.cart_id && !cartId) {
      setCartId(data.cart_id);
    }
  } catch (e) {
    console.error('Cart sync error:', e);
    throw e;
  }
}

export async function serverCartDeleteItem(productId: string): Promise<void> {
  const coreApiBase = getCoreApiBase();
  const authToken = getAuthToken();
  const cartId = getCartId();

  if (!cartId) {
    throw new Error('Cart not found');
  }

  const headers: HeadersInit = {};
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const url = `${coreApiBase}/api/cart/items/${encodeURIComponent(productId)}?cart_id=${encodeURIComponent(cartId)}`;

  try {
    const res = await fetch(url, { 
      method: 'DELETE',
      headers
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw new Error(errorBody.message || 'Failed to delete cart item');
    }
  } catch (e) {
    console.error('Cart delete error:', e);
    throw e;
  }
}

export async function serverCartLoad(): Promise<{ id: string; items: ServerCartItem[]; total: number } | null> {
  const coreApiBase = getCoreApiBase();
  const authToken = getAuthToken();
  const cartId = getCartId();

  if (!cartId) return null;

  const headers: HeadersInit = {};
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const url = `${coreApiBase}/api/cart?cart_id=${encodeURIComponent(cartId)}`;

  try {
    const res = await fetch(url, { headers });
    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error('Failed to load cart');
    }

    return await res.json();
  } catch (e) {
    console.error('Cart load error:', e);
    return null;
  }
}

export async function mergeCartWithUser(userEmail: string): Promise<void> {
  const coreApiBase = getCoreApiBase();
  const cartId = getCartId();

  if (!cartId) return;

  const payload = { cart_id: cartId, user: userEmail };

  try {
    const res = await fetch(`${coreApiBase}/api/cart/merge`, { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify(payload) 
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw new Error(errorBody.message || 'Failed to merge cart');
    }
  } catch (e) {
    console.error('Cart merge error:', e);
    throw e;
  }
}

export async function applyPromo(code: string): Promise<{ code: string; discount: number }> {
  const coreApiBase = getCoreApiBase();
  const authToken = getAuthToken();
  const cartId = getCartId();

  if (!cartId) {
    throw new Error('Cart not found');
  }

  const headers: HeadersInit = {
    'Content-Type': 'application/json'
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const body = { cart_id: cartId, code };

  try {
    const res = await fetch(`${coreApiBase}/api/cart/promo`, { 
      method: 'POST', 
      headers, 
      body: JSON.stringify(body) 
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw new Error(errorBody.message || 'Failed to apply promo');
    }

    const json = await res.json();
    return { code: String(json?.code || code), discount: Number(json?.discount || 0) };
  } catch (e) {
    console.error('Promo apply error:', e);
    throw e;
  }
}
