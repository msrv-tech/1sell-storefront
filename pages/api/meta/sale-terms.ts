import { withStore } from '../../../lib/server/store-api'
import { storeSaleTerms } from '../../../lib/server/sale-terms'

export default withStore(async (req, res, store) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }
  return res.json(await storeSaleTerms(store))
})
