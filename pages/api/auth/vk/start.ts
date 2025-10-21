import type { NextApiRequest, NextApiResponse } from 'next'
import { createOAuthUrl } from '../../../../lib/oauth_utils'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const returnUrl = typeof req.query.return === 'string' ? req.query.return : '/account'
  const origin = req.headers.origin || 'http://localhost:3000'
  
  try {
    // Создаем OAuth URL с правильным state
    const oauthUrl = createOAuthUrl('vk', returnUrl, origin)
    
    if (!oauthUrl) {
      return res.status(400).json({ error: 'Failed to create OAuth URL' })
    }
    
    // Редиректим на VK OAuth
    res.redirect(oauthUrl)
  } catch (error) {
    console.error('VK OAuth start error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}


