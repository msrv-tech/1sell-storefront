import { createHash } from 'node:crypto'
import type { NextApiResponse } from 'next'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { StoreApi } from './store-api'
import type { SaleTerms, SaleTermsState } from '../sale-terms'

const text = z.string().trim().min(1)
const documentUrl = z.string().url().refine(value => {
  const url = new URL(value)
  return url.protocol === 'https:' && !url.username && !url.password
})
const documents = z.object({ offer: documentUrl, payment: documentUrl, delivery: documentUrl, returns: documentUrl })
const sellerDetails = z.object({ name: text, inn: text, registrationNumber: text, address: text, email: z.string().email() })
const settings = z.object({
  approvedBySeller: z.literal(true), version: text.max(100),
  seller: sellerDetails, documents,
})

function approvedTerms(tenantId: string) {
  const config = process.env.STORE_SALE_TERMS
  if (config === undefined) return null
  try {
    const parsed: unknown = JSON.parse(config)
    if (parsed && typeof parsed === 'object' && Object.prototype.hasOwnProperty.call(parsed, tenantId)) {
      const { approvedBySeller, ...terms } = settings.parse((parsed as Record<string, unknown>)[tenantId])
      return { tenantId, ...terms }
    }
  } catch {
    // Invalid configuration must not enable checkout.
  }
  return null
}

const unavailable: SaleTermsState = { required: true, terms: null }
const inactive: SaleTermsState = { required: false, terms: null }
const coreTerms = z.object({
  tenant_id: z.string(),
  version: z.string().nullable(),
  document_url: z.string().nullable(),
  sale_settings: z.object({
    seller: sellerDetails.extend({ email: text }), documents,
    shipping: z.object({
      delivery: z.object({ fee: z.string().regex(/^\d{1,8}\.\d{2}$/), description: text.nullable() }).nullable(),
      pickup: text.nullable(),
    }).refine(options => Boolean(options.delivery || options.pickup)),
  }).nullish(),
})

export async function storeSaleTerms(store: StoreApi | null): Promise<SaleTermsState> {
  if (!store) return unavailable
  const { tenantId, hostname } = store
  if (!hostname && process.env.STORE_SALE_TERMS === undefined) return inactive

  const approved = approvedTerms(tenantId)
  try {
    const base = store.coreBase('http://localhost:8080/api/v1/')
    const url = new URL('meta/sale-terms', base.endsWith('/') ? base : base + '/')
    const headers: Record<string, string> = { accept: 'application/json' }
    if (!hostname) headers['x-tenant-id'] = tenantId
    const response = await store.fetchCore(url.toString(), { headers, cache: 'no-store', redirect: 'error' })
    if (!response.ok) return unavailable
    const current = coreTerms.parse(await response.json())
    if (current.tenant_id !== tenantId) return unavailable
    if (current.sale_settings) {
      if (!current.version || current.document_url !== current.sale_settings.documents.offer) return unavailable
      return { required: true, terms: { tenantId, version: current.version, ...current.sale_settings } }
    }
    if (current.version === null && current.document_url === null && !approved) return inactive
    if (!approved || current.version !== approved.version ||
        current.document_url !== approved.documents.offer) return unavailable
    return { required: true, terms: approved }
  } catch {
    return unavailable
  }
}

export function acceptsTerms(terms: SaleTerms | null, acceptance: unknown): terms is SaleTerms {
  if (!terms || !acceptance || typeof acceptance !== 'object') return false
  const { tenantId, version } = acceptance as Partial<SaleTerms>
  return (tenantId === undefined || tenantId === terms.tenantId) && version === terms.version
}

function acceptanceFile(directory: string, tenantId: string, source: string, id: string) {
  const key = createHash('sha256').update(JSON.stringify([tenantId, source, id])).digest('hex')
  return join(directory, key + '.json')
}

export async function setConfirmedQuoteAcceptanceHeader(res: NextApiResponse, tenantId: string, id: string, output: string) {
  const quote = JSON.parse(output)
  if (quote.tenant_id === tenantId && quote.status === 'confirmed') {
    await setQuoteAcceptanceHeader(res, tenantId, id)
  }
}

export async function setQuoteAcceptanceHeader(res: NextApiResponse, tenantId: string, id: string) {
  if (res.getHeader('X-Sale-Terms-Version')) return
  const directory = process.env.STORE_SALE_ACCEPTANCE_DIR
  if (!directory) return
  try {
    const saved = JSON.parse(await readFile(acceptanceFile(directory, tenantId, 'quote', id), 'utf8'))
    res.setHeader('X-Sale-Terms-Version', encodeURIComponent(saved.terms.version))
  } catch {
    // Older quotes may have no acceptance record.
  }
}
