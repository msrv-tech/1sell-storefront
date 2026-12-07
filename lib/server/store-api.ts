import { Agent as HttpsAgent } from 'node:https'
import { isIP } from 'node:net'
import fetchFromNode from 'cross-fetch'
import type { NextApiRequest, NextApiResponse } from 'next'
import { resolveStore, type Store } from './store-domain'

type CoreFetch = (url: string, init?: RequestInit) => Promise<Response>

export type StoreApi = Store & {
  coreBase: (fallback: string, useLegacyPublicBase?: boolean) => string
  fetchCore: CoreFetch
}

export function createStoreApi(store: Store, legacyFetch: CoreFetch = fetch): StoreApi | null {
  const configuredBase = process.env.CORE_API_BASE_URL
  if (store.hostname && !configuredBase) return null

  const fetchCore: CoreFetch = async (url, init) => {
    if (!store.hostname) return legacyFetch(url, init)

    const core = new URL(configuredBase!)
    if (new URL(url).origin !== core.origin) throw new Error('Invalid Core API origin')

    const headers = new Headers(init?.headers)
    headers.delete('x-tenant-id')
    headers.set('host', store.hostname)

    // Route HTTP by storefront Host while using the configured Core name for TLS.
    const coreName = core.hostname.replace(/^\[|\]$/g, '')
    const agent = core.protocol === 'https:'
      ? new HttpsAgent({ keepAlive: false, servername: isIP(coreName) ? '' : coreName })
      : undefined
    const request: RequestInit & { agent?: HttpsAgent } = { ...init, headers, redirect: 'error', agent }
    return fetchFromNode(url, request)
  }

  return {
    ...store,
    coreBase: (fallback, useLegacyPublicBase = true) => {
      if (store.hostname) return configuredBase!
      return configuredBase || (useLegacyPublicBase && process.env.NEXT_PUBLIC_CORE_API_BASE_URL) || fallback
    },
    fetchCore,
  }
}

export function withStore(
  handler: (req: NextApiRequest, res: NextApiResponse, store: StoreApi) => unknown,
  options: { publicData?: boolean; legacyFetch?: CoreFetch } = {},
) {
  return (req: NextApiRequest, res: NextApiResponse) => {
    const store = resolveStore(req.headersDistinct?.host ?? req.headers?.host)
    if (!store) {
      res.setHeader('Cache-Control', 'private, no-store')
      return res.status(404).json({ error: 'Unknown storefront' })
    }

    if (!options.publicData || store.hostname) res.setHeader('Cache-Control', 'private, no-store')
    if (options.publicData && store.hostname) res.setHeader('Vary', 'Host')

    const api = createStoreApi(store, options.legacyFetch)
    if (!api) {
      return res.status(503).json({ error: 'CORE_API_BASE_URL not configured' })
    }
    return handler(req, res, api)
  }
}
