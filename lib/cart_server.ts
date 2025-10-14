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


