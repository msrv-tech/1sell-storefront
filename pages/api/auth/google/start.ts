import type { NextApiRequest, NextApiResponse } from 'next'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const ret = typeof req.query.return === 'string' ? req.query.return : '/account'
  // Эмулируем успешный OAuth и возвращаем email
  const email = 'google.user@example.com'
  const url = new URL(ret, 'http://localhost')
  url.searchParams.set('oauth_email', email)
  res.redirect(url.pathname + (url.search || '') + (url.hash || ''))
}
