import { z } from "zod";
import fetch from "cross-fetch";
import { getSession, setSession } from './session'

export const productSchema = z.object({
  id: z.string().optional(),
  external_id: z.string().optional(),
  title: z.string(),
  description: z.string().optional(),
  brand: z.string().optional(),
  category: z.string().optional(),
  images: z.array(z.string().url()).optional(),
  attributes: z.record(z.any()).optional(),
  updated_at: z.string().datetime().optional(),
});

export type Product = z.infer<typeof productSchema>;

export const orderSchema = z.object({
  id: z.string(),
  status: z.string(),
  total: z.number(),
});

export type Order = z.infer<typeof orderSchema>;

export const offerSchema = z.object({
  id: z.string().optional(),
  product_id: z.string().optional(),
  sku: z.string().optional(),
  price: z.number().optional(),
  currency: z.string().optional(),
});

export type Offer = z.infer<typeof offerSchema>;

// Use Next.js API route as proxy to avoid CORS in browser
const BASE_URL = typeof window === "undefined"
  ? (process.env.NEXT_PUBLIC_CORE_API_BASE_URL || "http://localhost:8080")
  : "";

const cache = new Map<string, { ts: number; data: unknown }>();
const TTL_MS = 30_000;

function cacheKey(path: string, params: Record<string, string | undefined>): string {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") usp.set(k, v);
  }
  return `${path}?${usp.toString()}`;
}

async function getJson<T>(path: string, params: Record<string, string | undefined>): Promise<T> {
  const key = cacheKey(path, params);
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && now - cached.ts < TTL_MS) {
    return cached.data as T;
  }
  const isBrowser = typeof window !== "undefined";
  const serverPath = path.replace(/^\//, "");
  const url = isBrowser ? new URL(`/api${path}`, window.location.origin) : new URL(serverPath, BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") url.searchParams.set(k, v);
  }
  const headers: Record<string, string> = { accept: 'application/json', 'x-requested-with': 'storefront' }
  const s = getSession()
  if (s?.token) headers['authorization'] = `Bearer ${s.token}`
  const res = await fetchWithHandling(url.toString(), { headers });
  if (!res.ok) {
    throw new Error(`Request failed ${res.status}`);
  }
  const data = (await res.json()) as unknown;
  cache.set(key, { ts: now, data });
  return data as T;
}

export async function listCatalogProducts(params: { category?: string; q?: string; page?: number; pageSize?: number; sort?: string; brand?: string; price_min?: string; price_max?: string } = {}): Promise<Product[]> {
  const qp: Record<string, string | undefined> = {
    category: params.category,
    q: params.q,
    page: params.page != null ? String(params.page) : undefined,
    pageSize: params.pageSize != null ? String(params.pageSize) : undefined,
    sort: params.sort,
    brand: params.brand,
    price_min: params.price_min,
    price_max: params.price_max,
  };
  const data = await getJson<unknown>("/catalog/products", qp);
  // Accept either an array of products or an envelope { items: Product[] }
  const directArray = z.array(productSchema).safeParse(data);
  if (directArray.success) return directArray.data;
  const maybeEnvelope = z
    .object({ items: z.array(productSchema) })
    .passthrough()
    .safeParse(data);
  if (maybeEnvelope.success) return maybeEnvelope.data.items;
  if (process.env.NODE_ENV !== "production") {
    // eslint-disable-next-line no-console
    console.error("Invalid products payload", data);
  }
  throw new Error("Invalid Product[] payload");
}

export async function listCatalogOffers(params: { product_id?: string } = {}): Promise<Offer[]> {
  const data = await getJson<unknown>("/catalog/offers", params);
  const arr = z.array(offerSchema).safeParse(data);
  if (!arr.success) throw new Error("Invalid Offer[] payload");
  return arr.data;
}

async function postJson<TRequest extends Record<string, unknown>, TResponse>(path: string, body: TRequest): Promise<TResponse> {
  const isBrowser = typeof window !== "undefined";
  const serverPath = path.replace(/^\//, "");
  const url = isBrowser ? new URL(`/api${path}`, window.location.origin) : new URL(serverPath, BASE_URL);
  const headers: Record<string, string> = { "content-type": "application/json", accept: "application/json", 'x-requested-with': 'storefront' }
  const s = getSession()
  if (s?.token) headers['authorization'] = `Bearer ${s.token}`
  const res = await fetchWithHandling(url.toString(), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Request failed ${res.status}`);
  }
  return (await res.json()) as TResponse;
}

export async function createOrder(payload: { items: Array<Record<string, unknown>> }): Promise<Order> {
  const data = await postJson<Parameters<typeof createOrder>[0], unknown>("/orders", payload);
  const parsed = orderSchema.safeParse(data);
  if (!parsed.success) throw new Error("Invalid Order payload");
  return parsed.data;
}

export type OrdersDelta = { orders: Order[]; nextUpdatedSince?: string | null };

export async function listOrdersDelta(params: { updated_since?: string; status?: string; channel?: string; limit?: number; cursor?: string } = {}): Promise<OrdersDelta> {
  const isBrowser = typeof window !== "undefined";
  const serverPath = "/orders".replace(/^\//, "");
  const url = isBrowser ? new URL(`/api/${serverPath}`, window.location.origin) : new URL(serverPath, BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") url.searchParams.set(k, String(v));
  }
  const headers: Record<string, string> = { accept: 'application/json', 'x-requested-with': 'storefront' }
  const s = getSession()
  if (s?.token) headers['authorization'] = `Bearer ${s.token}`
  const res = await fetchWithHandling(url.toString(), { headers });
  if (!res.ok) throw new Error(`Request failed ${res.status}`);
  const nextUpdated = res.headers.get("x-next-updated-since");
  const data = (await res.json()) as unknown;
  const arr = z.array(orderSchema).safeParse(data);
  if (!arr.success) throw new Error("Invalid Order[] payload");
  return { orders: arr.data, nextUpdatedSince: nextUpdated };
}

export async function createPaymentIntent(amount: number): Promise<{ payment_intent: string; client_secret: string; amount: number; currency: string }>{
  return await postJson("/payments/intent", { amount });
}

export async function confirmPayment(payment_intent: string): Promise<{ payment_intent: string; status: string }>{
  return await postJson("/payments/confirm", { payment_intent });
}


async function fetchWithHandling(input: RequestInfo, init?: RequestInit): Promise<Response> {
  const maxRetries = 3;
  let attempt = 0;
  while (true) {
    const res = await fetch(input, init);
    if (res.status === 401) {
      setSession(null);
      if (typeof window !== 'undefined') window.location.assign('/account');
      return res;
    }
    if (res.status !== 429) return res;
    attempt += 1;
    if (attempt > maxRetries) return res;
    const retryAfter = parseInt(res.headers.get('retry-after') || '0', 10);
    const delayMs = (retryAfter > 0 ? retryAfter : Math.min(2 ** attempt, 10)) * 1000;
    await new Promise((r) => setTimeout(r, delayMs));
  }
}
