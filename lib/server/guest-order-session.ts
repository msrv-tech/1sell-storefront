import { createHash, randomBytes } from 'node:crypto'
import type { NextApiRequest, NextApiResponse } from 'next'
import type { Store } from './store-domain'

export const guestOrderSessionHeader = 'X-Guest-Order-Session'
const tokenPattern = /^[A-Za-z0-9_-]{43}$/

export function validOrderId(id: unknown): id is string {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(id)
}

function cookieName(store: Store, id: string) {
  const scope = JSON.stringify([store.hostname, store.tenantId, id])
  return 'sf_guest_order_' + createHash('sha256').update(scope).digest('hex')
}

export function readGuestOrderSession(req: NextApiRequest, store: Store, id: string) {
  const token = req.cookies[cookieName(store, id)]
  return token && tokenPattern.test(token) ? token : undefined
}

export function saveGuestOrderSession(res: NextApiResponse, store: Store, id: string, token: string | null) {
  if (token !== null && !tokenPattern.test(token)) return
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  const expiry = token === null ? '; Max-Age=0' : ''
  res.setHeader('Set-Cookie', `${cookieName(store, id)}=${token ?? ''}; Path=/api/orders; HttpOnly; SameSite=Lax${secure}${expiry}`)
}

export function prepareGuestOrderSession(req: NextApiRequest, res: NextApiResponse, store: Store, id: string) {
  if (!readGuestOrderSession(req, store, id)) {
    saveGuestOrderSession(res, store, id, randomBytes(32).toString('base64url'))
  }
}
