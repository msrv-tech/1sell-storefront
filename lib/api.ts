import { z } from "zod";
import fetch from "cross-fetch";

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
  const url = isBrowser ? new URL(`/api${path}`, window.location.origin) : new URL(path, BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "") url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), { headers: { "accept": "application/json" } });
  if (!res.ok) {
    throw new Error(`Request failed ${res.status}`);
  }
  const data = (await res.json()) as unknown;
  cache.set(key, { ts: now, data });
  return data as T;
}

export async function listCatalogProducts(params: { category?: string; q?: string } = {}): Promise<Product[]> {
  const data = await getJson<unknown>("/catalog/products", params);
  const arr = z.array(productSchema).safeParse(data);
  if (!arr.success) throw new Error("Invalid Product[] payload");
  return arr.data;
}


