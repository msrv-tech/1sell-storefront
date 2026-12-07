import { withStore } from '../../../../lib/server/store-api'

export default withStore(async (req, res, store) => {
  const returnUrl = typeof req.query.return === 'string' ? req.query.return : '/account'
  const coreApiBase = store.coreBase('http://localhost:8080', false).replace(/\/$/, '')
  const authBase = store.hostname ? coreApiBase : coreApiBase + '/api'
  
  try {
    // Проксируем OAuth start запрос в Core API
    const response = await store.fetchCore(`${authBase}/auth/google/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ return_url: returnUrl })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return res.status(response.status).json({ 
        error: errorData.message || 'Failed to start Google OAuth' 
      })
    }

    const data = await response.json()
    
    if (data.redirect_url) {
      res.redirect(data.redirect_url)
    } else {
      res.status(400).json({ error: 'No redirect URL received from Core API' })
    }
  } catch (error) {
    console.error('Google OAuth start error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})
