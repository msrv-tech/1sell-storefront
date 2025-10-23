import { OAUTH_PROVIDERS, updateOAuthConfig } from '../../lib/oauth_utils'

describe('updateOAuthConfig', () => {
  beforeEach(() => {
    OAUTH_PROVIDERS.google.clientId = ''
    OAUTH_PROVIDERS.google.scope = 'openid email profile'
    OAUTH_PROVIDERS.vk.clientId = ''
    OAUTH_PROVIDERS.vk.scope = 'email'
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('обновляет client_id и scopes для известных провайдеров', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})

    updateOAuthConfig({
      oauth_providers: ['google', 'vk'],
      oauth: {
        google: { client_id: 'google-123', scope: ['openid', 'profile'] },
        vk: { client_id: 'vk-456', scope: 'email friends' }
      }
    })

    expect(OAUTH_PROVIDERS.google.clientId).toBe('google-123')
    expect(OAUTH_PROVIDERS.google.scope).toBe('openid profile')
    expect(OAUTH_PROVIDERS.vk.clientId).toBe('vk-456')
    expect(OAUTH_PROVIDERS.vk.scope).toBe('email friends')
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('сбрасывает настройки провайдера, который отсутствует в списке', () => {
    OAUTH_PROVIDERS.vk.clientId = 'vk-old'
    OAUTH_PROVIDERS.vk.scope = 'friends'

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})

    updateOAuthConfig({
      oauth_providers: ['google'],
      oauth: {
        google: { client_id: 'google-123', scope: 'openid email profile' }
      }
    })

    expect(OAUTH_PROVIDERS.google.clientId).toBe('google-123')
    expect(OAUTH_PROVIDERS.google.scope).toBe('openid email profile')
    expect(OAUTH_PROVIDERS.vk.clientId).toBe('')
    expect(OAUTH_PROVIDERS.vk.scope).toBe('email')
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('логирует предупреждения, когда не хватает ключей конфигурации', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})

    updateOAuthConfig({
      oauth_providers: ['google']
    })

    expect(OAUTH_PROVIDERS.google.clientId).toBe('')
    expect(OAUTH_PROVIDERS.google.scope).toBe('openid email profile')
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('client_id'))
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('scopes'))
  })
})
