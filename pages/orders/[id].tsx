import type { GetServerSideProps } from 'next'
import { useCallback, useState } from 'react'

type Order = { id: string; status?: string; total?: number; items?: Array<{ sku?: string; offer_id?: string; qty?: number; price?: number }> }

type Props = { order: Order | null }

import { useCart } from '../../lib/cart_context'

export default function OrderDetailsPage({ order }: Props) {
  const { add } = useCart()
  const [currentOrder, setCurrentOrder] = useState(order)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [cancelMessage, setCancelMessage] = useState<string | null>(null)

  const items = currentOrder?.items || []

  const handleCancel = useCallback(async () => {
    const baseOrder = currentOrder
    if (!baseOrder) return

    setIsCancelling(true)
    setCancelError(null)
    setCancelMessage(null)

    try {
      const cancelResponse = await fetch(`/api/orders/${baseOrder.id}/cancel`, { method: 'POST' })
      const cancelText = await cancelResponse.text()
      let cancelPayload: any = null

      if (cancelText) {
        try {
          cancelPayload = JSON.parse(cancelText)
        } catch {
          // Игнорируем ошибки парсинга: Core может вернуть не-JSON тело
        }
      }

      if (!cancelResponse.ok) {
        const message = cancelPayload?.message || cancelPayload?.error || 'Не удалось отменить заказ.'
        throw new Error(String(message))
      }

      let nextOrder: Order | null = null
      try {
        const refreshResponse = await fetch(`/api/orders/${baseOrder.id}`)
        if (refreshResponse.ok) {
          nextOrder = await refreshResponse.json()
        }
      } catch {
        // Если обновление не удалось, попробуем применить данные ответа отмены
      }

      if (!nextOrder && cancelPayload && typeof cancelPayload === 'object') {
        nextOrder = { ...baseOrder, ...cancelPayload }
      }

      setCurrentOrder(nextOrder ?? { ...baseOrder })
      setCancelMessage('Заказ отменён.')
    } catch (err: any) {
      const message = err?.message || 'Не удалось отменить заказ.'
      setCancelError(message)
    } finally {
      setIsCancelling(false)
    }
  }, [currentOrder])

  if (!currentOrder) {
    return (
      <div style={{ maxWidth: 900, margin: '0 auto', padding: 16 }}>
        <h1>Заказ</h1>
        <p>Не найден.</p>
        <a href="/account#tab=orders"><button>К заказам</button></a>
      </div>
    )
  }
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 16 }}>
      <h1>Заказ #{currentOrder.id}</h1>
      <div style={{ marginBottom: 12, color: '#555' }}>Статус: {currentOrder.status || '—'}; Сумма: {currentOrder.total ?? '—'}</div>
      {cancelMessage && (
        <div style={{ marginBottom: 8, color: '#1a7f37' }}>{cancelMessage}</div>
      )}
      {cancelError && (
        <div style={{ marginBottom: 8, color: '#b42318' }}>{cancelError}</div>
      )}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button onClick={handleCancel} disabled={isCancelling}>
          {isCancelling ? 'Отмена…' : 'Отменить'}
        </button>
        <button onClick={() => {
          for (const it of items) {
            const id = (it.sku || it.offer_id || '') as string
            if (id) add({ productId: id, title: `SKU ${id}`, qty: it.qty || 1, price: it.price || 0 })
          }
          window.location.assign('/checkout')
        }}>Повторить заказ</button>
      </div>
      <h2 style={{ marginTop: 0 }}>Товары</h2>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {items.map((it, idx) => (
          <li key={idx} style={{ borderBottom: '1px solid #eee', padding: 8 }}>
            <div>SKU: {it.sku || it.offer_id || '—'}</div>
            <div>Кол-во: {it.qty ?? '—'} | Цена: {it.price ?? '—'}</div>
          </li>
        ))}
      </ul>
      <a href="/account#tab=orders"><button>К заказам</button></a>
    </div>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, req }) => {
  const id = typeof params?.id === 'string' ? params.id : ''
  try {
    const base = process.env.NEXT_PUBLIC_SITE_URL || `http://${req.headers.host}`
    const r = await fetch(`${base}/api/orders/${id}`)
    if (!r.ok) return { props: { order: null } }
    const order = await r.json()
    return { props: { order } }
  } catch {
    return { props: { order: null } }
  }
}


