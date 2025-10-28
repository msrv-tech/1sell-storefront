import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { setSession } from '../../lib/session'

export default function SignedLinkPage() {
  const router = useRouter()
  const [msg, setMsg] = useState<string>('Подтверждаем ссылку...')
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    const run = async () => {
      const email = typeof router.query.email === 'string' ? router.query.email : undefined
      const token = (typeof router.query.token === 'string' ? router.query.token : undefined) ||
                    (typeof router.query.otp === 'string' ? router.query.otp : undefined)
      if (!email || !token) {
        setErr('Некорректная ссылка');
        return;
      }
      try {
        const res = await fetch('/api/auth/otp/verify', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email, otp: token }),
        })
        const j = await res.json().catch(()=>({}))
        if (!res.ok) throw new Error(j?.error || 'Не удалось подтвердить ссылку')
        setSession({ email, token: j?.token })
        setMsg('Вход выполнен, перенаправляем...')
        const next = typeof router.query.redirect === 'string' ? router.query.redirect : '/account'
        await router.replace(next)
      } catch (e: any) {
        setErr(String(e?.message || e))
      }
    }
    if (router.isReady) run()
  }, [router])

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <h1>Подтверждение входа</h1>
      {err ? <p style={{ color: '#b00' }}>{err}</p> : <p style={{ color: '#2563eb' }}>{msg}</p>}
    </div>
  )
}


