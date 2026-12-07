import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { getSession } from '../lib/session'

type Payment = {
  order_id: string
  amount: string | number
  currency: string
  payment_status: string
  reservation_state: string
  next_action: { type: 'redirect'; redirect_url: string } | null
}

const statusLabels: Record<string, string> = {
  not_started: 'Ожидает оплаты',
  created: 'Платёж создан',
  pending: 'Платёж обрабатывается',
  requires_action: 'Ожидает подтверждения',
  succeeded: 'Оплата подтверждена',
  failed: 'Платёж отклонён',
  cancelled: 'Платёж отменён',
  refunded: 'Платёж возвращён',
  unavailable: 'Оплата сейчас недоступна',
  reconciliation_required: 'Требуется сверка платежа',
}

function redirectUrl(action: Payment['next_action']) {
  if (action?.type !== 'redirect') return
  try {
    const url = new URL(action.redirect_url)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {
    // Core can still be queried for the current payment state.
  }
}

export default function OrderPayment({ orderId, notFoundFallback, disabled }: {
  orderId: string
  notFoundFallback?: ReactNode
  disabled?: boolean
}) {
  const [payment, setPayment] = useState<Payment>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const hasNotFoundFallback = notFoundFallback !== undefined

  const request = useCallback(async (method: 'GET' | 'POST') => {
    setBusy(true)
    setError('')
    try {
      const token = getSession()?.token
      const headers = new Headers({ 'x-requested-with': 'storefront' })
      if (token) headers.set('authorization', `Bearer ${token}`)
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/checkout/payment`, {
        method, headers, cache: 'no-store',
      })
      if (response.status === 404 && hasNotFoundFallback) {
        setNotFound(true)
        return
      }
      if (!response.ok) throw new Error()
      const current: Payment = await response.json()
      if (current.order_id !== orderId) throw new Error()
      setPayment(current)
      const url = redirectUrl(current.next_action)
      if (method === 'POST' && url) window.location.assign(url)
    } catch {
      setError(method === 'POST' ? 'Не удалось запустить оплату' : 'Не удалось проверить оплату заказа')
    } finally {
      setBusy(false)
    }
  }, [orderId, hasNotFoundFallback])

  useEffect(() => {
    void request('GET')
  }, [request])

  const canPay = payment?.reservation_state === 'held' &&
    ['not_started', 'unavailable', 'created', 'pending', 'requires_action'].includes(payment.payment_status)

  if (notFound) return <>{notFoundFallback}</>

  return (
    <section>
      <h2>Оплата заказа №{orderId}</h2>
      {payment && <>
        <p>К оплате {payment.amount} {payment.currency}</p>
        <p role="status">{statusLabels[payment.payment_status] || payment.payment_status}</p>
      </>}
      {error && <p role="alert">{error}</p>}
      {canPay && <button disabled={busy || disabled} onClick={() => void request('POST')}>Перейти к оплате</button>}
      <button disabled={busy || disabled} onClick={() => void request('GET')}>Обновить статус оплаты</button>
    </section>
  )
}
