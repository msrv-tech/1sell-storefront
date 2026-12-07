import { prepareGuestOrderSession, validOrderId } from '../../../../../lib/server/guest-order-session'
import { withStore } from '../../../../../lib/server/store-api'

export default withStore((req, res, store) => {
  if (!store.hostname) return res.status(404).end()
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end()
  }
  if (req.headers['x-requested-with'] !== 'storefront') return res.status(403).end()
  if (!validOrderId(req.query.id)) return res.status(400).end()
  if (!req.headers.authorization) prepareGuestOrderSession(req, res, store, req.query.id)
  return res.status(204).end()
})
