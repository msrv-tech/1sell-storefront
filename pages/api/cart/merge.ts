import { withStore } from '../../../lib/server/store-api'

export default withStore(async (req, res, store) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }
  res.setHeader('Cache-Control', 'no-store');
  const base = store.coreBase('');
  const url = base.replace(/\/$/, '') + '/cart/merge';
  const body = req.body ?? {};
  try {
    if (base) {
      const upstream = await store.fetchCore(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) });
      const text = await upstream.text();
      const status = upstream.status;
      try { return res.status(status).json(JSON.parse(text)); } catch { return res.status(status).send(text); }
    }
  } catch {}
  return res.status(503).json({ error: 'Core API unavailable' });
})
