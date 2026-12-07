import { withStore } from '../../../lib/server/store-api'
import { forwardBuyerRequest } from '../../../lib/server/buyer-proxy'

export default withStore((req, res, store) => {
  const body = req.body === '' ? undefined : req.body
  return forwardBuyerRequest(req, res, store, 'agent-checkout/grants', 'POST', undefined, body)
})
