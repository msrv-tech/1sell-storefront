import React, { useState, useEffect } from 'react'
import { useToast } from '../lib/toast'
import { setSession, Session } from '../lib/session'
import { mergeCartWithUser } from '../lib/cart_server'

interface LoginFormProps {
  onLogin: (session: Session) => void
  onClose?: () => void
}

type LoginMethod = 'email' | 'otp' | 'google' | 'vk'

const LoginForm: React.FC<LoginFormProps> = ({ onLogin, onClose }) => {
  const [method, setMethod] = useState<LoginMethod>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const { show } = useToast()

  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)

  // Обратный отсчет для повторной отправки OTP
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  const sendOTP = async () => {
    if (!emailValid) {
      show({ type: 'error', text: 'Введите корректный email' })
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })

      const data = await response.json()

      if (response.ok) {
        setOtpSent(true)
        setCountdown(60) // 60 секунд до повторной отправки
        show({ type: 'success', text: 'OTP код отправлен на email' })
        
        // В демо режиме показываем код
        if (data.demo_otp) {
          show({ type: 'info', text: `Демо OTP код: ${data.demo_otp}` })
        }
      } else {
        show({ type: 'error', text: data.error || 'Ошибка отправки OTP' })
      }
    } catch (error) {
      show({ type: 'error', text: 'Ошибка сети' })
    } finally {
      setLoading(false)
    }
  }

  const verifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      show({ type: 'error', text: 'Введите 6-значный код' })
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      })

      const data = await response.json()

      if (response.ok) {
        const session: Session = { email, token: data.session.token }
        setSession(session)
        onLogin(session)
        show({ type: 'success', text: 'Вход выполнен успешно' })
        
        // Объединяем корзину гостя с пользователем
        await mergeCartWithUser(email)
        
        onClose?.()
      } else {
        show({ type: 'error', text: data.error || 'Неверный код' })
      }
    } catch (error) {
      show({ type: 'error', text: 'Ошибка сети' })
    } finally {
      setLoading(false)
    }
  }

  const handleEmailLogin = async () => {
    if (!emailValid) {
      show({ type: 'error', text: 'Введите корректный email' })
      return
    }

    const session: Session = { email }
    setSession(session)
    onLogin(session)
    show({ type: 'success', text: 'Вход выполнен' })
    
    // Объединяем корзину гостя с пользователем
    await mergeCartWithUser(email)
    onClose?.()
  }

  const handleOAuthLogin = (provider: 'google' | 'vk') => {
    const returnUrl = window.location.origin + '/account'
    window.location.href = `/api/auth/${provider}/start?return=${encodeURIComponent(returnUrl)}`
  }

  return (
    <div style={{ 
      backgroundColor: 'white', 
      padding: 24, 
      borderRadius: 12, 
      boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
      maxWidth: 400,
      width: '100%'
    }}>
      <h2 style={{ 
        fontSize: 24, 
        fontWeight: 600, 
        marginBottom: 24, 
        textAlign: 'center',
        color: '#111827'
      }}>
        Вход в аккаунт
      </h2>

      {/* Выбор метода входа */}
      <div style={{ 
        display: 'flex', 
        gap: 8, 
        marginBottom: 24,
        backgroundColor: '#f3f4f6',
        padding: 4,
        borderRadius: 8
      }}>
        <button
          onClick={() => setMethod('email')}
          style={{
            flex: 1,
            padding: '8px 12px',
            border: 'none',
            borderRadius: 6,
            background: method === 'email' ? 'white' : 'transparent',
            color: method === 'email' ? '#111827' : '#6b7280',
            fontSize: 14,
            fontWeight: method === 'email' ? 500 : 400,
            cursor: 'pointer',
            boxShadow: method === 'email' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
          }}
        >
          Email
        </button>
        <button
          onClick={() => setMethod('otp')}
          style={{
            flex: 1,
            padding: '8px 12px',
            border: 'none',
            borderRadius: 6,
            background: method === 'otp' ? 'white' : 'transparent',
            color: method === 'otp' ? '#111827' : '#6b7280',
            fontSize: 14,
            fontWeight: method === 'otp' ? 500 : 400,
            cursor: 'pointer',
            boxShadow: method === 'otp' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
          }}
        >
          OTP
        </button>
      </div>

      {/* Email ввод */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ 
          display: 'block', 
          fontSize: 14, 
          fontWeight: 500, 
          marginBottom: 6,
          color: '#374151'
        }}>
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="example@email.com"
          style={{
            width: '100%',
            padding: '12px 16px',
            border: `1px solid ${email && !emailValid ? '#dc2626' : '#d1d5db'}`,
            borderRadius: 8,
            fontSize: 16,
            outline: 'none',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => e.target.style.borderColor = '#2563eb'}
          onBlur={(e) => e.target.style.borderColor = email && !emailValid ? '#dc2626' : '#d1d5db'}
        />
        {email && !emailValid && (
          <div style={{ color: '#dc2626', fontSize: 12, marginTop: 4 }}>
            Введите корректный email
          </div>
        )}
      </div>

      {/* OTP ввод */}
      {method === 'otp' && (
        <div style={{ marginBottom: 16 }}>
          <label style={{ 
            display: 'block', 
            fontSize: 14, 
            fontWeight: 500, 
            marginBottom: 6,
            color: '#374151'
          }}>
            Код подтверждения
          </label>
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '1px solid #d1d5db',
              borderRadius: 8,
              fontSize: 16,
              textAlign: 'center',
              letterSpacing: '0.2em',
              outline: 'none',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => e.target.style.borderColor = '#2563eb'}
            onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
          />
        </div>
      )}

      {/* Кнопки действий */}
      <div style={{ marginBottom: 16 }}>
        {method === 'email' ? (
          <button
            onClick={handleEmailLogin}
            disabled={!emailValid || loading}
            style={{
              width: '100%',
              padding: '12px 16px',
              backgroundColor: emailValid ? '#2563eb' : '#9ca3af',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              fontSize: 16,
              fontWeight: 500,
              cursor: emailValid ? 'pointer' : 'not-allowed',
              transition: 'background-color 0.2s'
            }}
          >
            {loading ? 'Вход...' : 'Войти'}
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            {!otpSent ? (
              <button
                onClick={sendOTP}
                disabled={!emailValid || loading}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  backgroundColor: emailValid ? '#059669' : '#9ca3af',
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 500,
                  cursor: emailValid ? 'pointer' : 'not-allowed'
                }}
              >
                {loading ? 'Отправка...' : 'Отправить код'}
              </button>
            ) : (
              <button
                onClick={verifyOTP}
                disabled={otp.length !== 6 || loading}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  backgroundColor: otp.length === 6 ? '#2563eb' : '#9ca3af',
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 500,
                  cursor: otp.length === 6 ? 'pointer' : 'not-allowed'
                }}
              >
                {loading ? 'Проверка...' : 'Подтвердить'}
              </button>
            )}
            
            {otpSent && countdown === 0 && (
              <button
                onClick={sendOTP}
                disabled={loading}
                style={{
                  padding: '12px 16px',
                  backgroundColor: 'white',
                  color: '#2563eb',
                  border: '1px solid #2563eb',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                Повторить
              </button>
            )}
          </div>
        )}
        
        {otpSent && countdown > 0 && (
          <div style={{ 
            textAlign: 'center', 
            fontSize: 12, 
            color: '#6b7280',
            marginTop: 8
          }}>
            Повторная отправка через {countdown}с
          </div>
        )}
      </div>

      {/* OAuth кнопки */}
      <div style={{ 
        borderTop: '1px solid #e5e7eb', 
        paddingTop: 16,
        marginTop: 16
      }}>
        <div style={{ 
          textAlign: 'center', 
          fontSize: 14, 
          color: '#6b7280',
          marginBottom: 12
        }}>
          Или войдите через
        </div>
        
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => handleOAuthLogin('google')}
            style={{
              flex: 1,
              padding: '12px 16px',
              backgroundColor: '#4285f4',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            <span>🔍</span>
            Google
          </button>
          
          <button
            onClick={() => handleOAuthLogin('vk')}
            style={{
              flex: 1,
              padding: '12px 16px',
              backgroundColor: '#0077ff',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            <span>VK</span>
            VK
          </button>
        </div>
      </div>
    </div>
  )
}

export default LoginForm
