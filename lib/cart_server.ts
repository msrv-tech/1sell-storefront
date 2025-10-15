import fetch from "cross-fetch";

// Browser-side: use Next.js API as прокси, server-side: hit CORE API directly if нужно в будущем

const isBrowser = typeof window !== "undefined";

// Хранение ETag для оптимистичной блокировки
function getStoredETag(): string | null {
  try {
    return isBrowser ? window.localStorage.getItem('sf_cart_etag') : null;
  } catch {
    return null;
  }
}

function storeETag(etag: string | null): void {
  try {
    if (isBrowser) {
      if (etag) {
        window.localStorage.setItem('sf_cart_etag', etag);
      } else {
        window.localStorage.removeItem('sf_cart_etag');
      }
    }
  } catch {}
}

// Типы ошибок для обработки
export class CartError extends Error {
  constructor(
    message: string,
    public code: 'unauthorized' | 'forbidden' | 'conflict' | 'validation' | 'unknown',
    public status: number,
    public details?: any
  ) {
    super(message);
    this.name = 'CartError';
  }
}

function handleCartError(status: number, body: any): CartError {
  let code: CartError['code'] = 'unknown';
  let message = 'Ошибка при работе с корзиной';

  switch (status) {
    case 401:
      code = 'unauthorized';
      message = 'Требуется авторизация';
      break;
    case 403:
      code = 'forbidden';
      message = 'Нет прав для выполнения операции';
      break;
    case 409:
      code = 'conflict';
      message = 'Корзина была изменена другим процессом. Обновите страницу';
      break;
    case 422:
      code = 'validation';
      message = body?.message || 'Некорректные данные';
      break;
    default:
      message = body?.message || body?.error || 'Неизвестная ошибка';
  }

  return new CartError(message, code, status, body);
}

export async function ensureCartId(): Promise<string> {
  try {
    if (isBrowser) {
      const existing = window.localStorage.getItem("sf_cart_id");
      if (existing) return existing;
    }
  } catch {}

  // Генерируем новый cart_id локально
  // Core API теперь поддерживает работу с корзинами по ID
  const newCartId = `cart_${Math.random().toString(36).slice(2)}_${Date.now()}`;
  
  try {
    if (isBrowser) {
      window.localStorage.setItem("sf_cart_id", newCartId);
    }
  } catch {}

  return newCartId;
}

export function getCartIdUnsafe(): string | null {
  try { return typeof window !== 'undefined' ? window.localStorage.getItem('sf_cart_id') : null } catch { return null }
}

export type ServerCartItem = { productId: string; title?: string; qty: number; price?: number };

export async function serverCartSyncItem(item: ServerCartItem): Promise<void> {
  let cartId = getCartIdUnsafe();
  
  // Если cartId нет, создаем корзину с реальным товаром
  if (!cartId) {
    await createNewCartWithItem(item);
    return; // Корзина уже создана с товаром
  }
  
  // Проверяем, существует ли корзина с таким ID
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart/items?cart_id=${encodeURIComponent(cartId)}`;
  
  const etag = getStoredETag();
  const headers: HeadersInit = {
    'content-type': 'application/json',
    'Idempotency-Key': `item_${item.productId}_${Date.now()}`
  };

  const body: any = {
    offer_id: item.productId,
    qty: item.qty,
  };

  if (etag) {
    body.if_match = etag;
  }

  try {
    const res = await fetch(url, { 
      method: 'POST', 
      headers,
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      // Если корзина не найдена, создаем новую
      if (res.status === 404) {
        const newCartId = await createNewCartWithItem(item);
        // Обновляем cartId в localStorage
        try { 
          if (typeof window !== 'undefined') {
            window.localStorage.setItem("sf_cart_id", newCartId);
          }
        } catch {}
        return;
      }
      
      const errorBody = await res.json().catch(() => ({}));
      throw handleCartError(res.status, errorBody);
    }

    // Обновляем ETag после успешной операции
    const newEtag = res.headers.get('etag');
    if (newEtag) storeETag(newEtag);
  } catch (e) {
    if (e instanceof CartError) throw e;
    throw new CartError('Ошибка сети при синхронизации корзины', 'unknown', 0);
  }
}

async function createNewCartWithItem(item: ServerCartItem): Promise<string> {
  // Создаем корзину с реальным товаром без cart_id
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + '/api/cart/items';
  
  try {
    const res = await fetch(url, { 
      method: 'POST', 
      headers: {
        'content-type': 'application/json',
        'Idempotency-Key': `create_${Date.now()}_${Math.random().toString(36).slice(2)}`
      },
      body: JSON.stringify({ offer_id: item.productId, qty: item.qty })
    });

    if (res.ok) {
      const json = await res.json();
      const cartId = json.id;
      if (cartId) {
        // Обновляем cartId в localStorage
        try { 
          if (typeof window !== 'undefined') {
            window.localStorage.setItem("sf_cart_id", cartId);
            console.log('Updated cartId in localStorage:', cartId);
          }
        } catch {}
        return cartId;
      }
    }
  } catch (e) {
    console.error('Error creating cart:', e);
  }

  // Fallback: генерируем ID локально
  const fallback = `cart_${Math.random().toString(36).slice(2)}_${Date.now()}`;
  try { 
    if (typeof window !== 'undefined') {
      window.localStorage.setItem("sf_cart_id", fallback);
    }
  } catch {}
  return fallback;
}

export async function serverCartDeleteItem(productId: string): Promise<void> {
  const cartId = getCartIdUnsafe();
  if (!cartId) {
    throw new CartError('Корзина не найдена', 'unknown', 404);
  }
  
  // Используем DELETE с cart_id, так как Core API теперь поддерживает это
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + 
    `/api/cart/items/${encodeURIComponent(productId)}?cart_id=${encodeURIComponent(cartId)}`;
  
  try {
    const res = await fetch(url, { method: 'DELETE' });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw handleCartError(res.status, errorBody);
    }

    // Обновляем ETag после успешной операции
    const newEtag = res.headers.get('etag');
    if (newEtag) storeETag(newEtag);
  } catch (e) {
    if (e instanceof CartError) throw e;
    throw new CartError('Ошибка сети при удалении из корзины', 'unknown', 0);
  }
}

export async function serverCartLoad(): Promise<{ id: string; items: ServerCartItem[]; total: number } | null> {
  const cartId = getCartIdUnsafe();
  if (!cartId) return null;
  
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart?cart_id=${encodeURIComponent(cartId)}`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) {
      if (res.status === 404) return null; // Корзина не найдена
      const errorBody = await res.json().catch(() => ({}));
      throw handleCartError(res.status, errorBody);
    }

    // Сохраняем ETag при загрузке
    const etag = res.headers.get('etag');
    if (etag) storeETag(etag);

    return (await res.json()) as any;
  } catch (e) {
    if (e instanceof CartError) throw e;
    return null; // Игнорируем сетевые ошибки при загрузке
  }
}

export async function mergeCartWithUser(userEmail: string): Promise<void> {
  const cartId = getCartIdUnsafe();
  const payload = { cart_id: cartId, user: userEmail };
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart/merge`;
  
  try {
    const res = await fetch(url, { 
      method: 'POST', 
      headers: { 'content-type': 'application/json' }, 
      body: JSON.stringify(payload) 
    });

    if (!res.ok) {
      const errorBody = await res.json().catch(() => ({}));
      throw handleCartError(res.status, errorBody);
    }
  } catch (e) {
    if (e instanceof CartError) throw e;
    // Игнорируем сетевые ошибки при мердже
  }
}

export async function applyPromo(code: string): Promise<{ code: string; discount: number }> {
  const cartId = getCartIdUnsafe();
  const etag = getStoredETag();
  const url = (typeof window !== 'undefined' ? '' : 'http://localhost:3000') + `/api/cart/promo`;
  
  const body: any = { cart_id: cartId, code };
  if (etag) body.if_match = etag;

  const res = await fetch(url, { 
    method: 'POST', 
    headers: { 'content-type': 'application/json' }, 
    body: JSON.stringify(body) 
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw handleCartError(res.status, errorBody);
  }

  const newEtag = res.headers.get('etag');
  if (newEtag) storeETag(newEtag);

  const json = await res.json();
  return { code: String(json?.code || code), discount: Number(json?.discount || 0) };
}
