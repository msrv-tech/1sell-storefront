import type { NextApiRequest, NextApiResponse } from 'next'
import { handleOAuthCallback, createOAuthRedirectUrl } from '../../../../lib/oauth_utils'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { code, state, error } = req.query
  const origin = req.headers.origin || 'http://localhost:3000'
  
  // Обрабатываем ошибки OAuth
  if (error) {
    const errorMessage = error as string
    console.error('Google OAuth error:', errorMessage)
    
    // Определяем понятное сообщение об ошибке
    let userMessage = 'oauth_error'
    switch (errorMessage) {
      case 'access_denied':
        userMessage = 'access_denied'
        break
      case 'invalid_request':
        userMessage = 'invalid_request'
        break
      default:
        userMessage = 'oauth_failed'
    }
    
    return res.redirect(`/account?error=${encodeURIComponent(userMessage)}`)
  }
  
  if (!code || !state) {
    return res.redirect('/account?error=missing_parameters')
  }
  
  try {
    // Обрабатываем OAuth callback
    const result = await handleOAuthCallback(
      'google',
      code as string,
      state as string,
      origin
    )
    
    if (!result.success) {
      return res.redirect(`/account?error=${encodeURIComponent(result.error || 'oauth_failed')}`)
    }
    
    // Создаем URL для редиректа
    const redirectUrl = createOAuthRedirectUrl(
      result.returnUrl || '/account',
      result.user!,
      result.error
    )
    
    res.redirect(redirectUrl)
  } catch (error) {
    console.error('Google OAuth callback error:', error)
    res.redirect('/account?error=oauth_failed')
  }
}
