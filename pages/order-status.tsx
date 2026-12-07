import { formatSaleAmount } from '../lib/sale-terms'
import { getSession } from '../lib/session'
import { useEffect, useState } from 'react'
import Header from '../components/Header'

type Receipt = { id: string; version: string; seller: string; total: number }

function sessionStorageReceipt(id: string): Receipt | undefined {
  try {
    const saved = sessionStorage.getItem(`sale-terms:order:${id}`)
    if (saved) return { ...JSON.parse(saved), id }
  } catch {
    // Order status can still be fetched without browser storage.
  }
}

type Order = { id: string; status?: string; total?: number }
const TERMINAL_STATUSES = new Set(['paid', 'fulfilled', 'failed', 'cancelled', 'canceled', 'completed'])

export default function OrderStatusPage() {
  const [id, setId] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Receipt>()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const usp = new URLSearchParams(window.location.search)
    const oid = usp.get('id') || ''
    if (oid) {
      setId(oid)
      const saved = sessionStorageReceipt(oid)
      setReceipt(saved)
      if (getSession()?.token || !saved) void fetchOrder(oid)
    }
  }, [])

  async function fetchOrder(orderId: string) {
    setLoading(true); setError(null)
    try {
      const token = getSession()?.token
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        headers: token ? { authorization: `Bearer ${token}` } : undefined,
      })
      const text = await res.text()
      let json: any = null
      try { json = JSON.parse(text) } catch {}
      if (!res.ok) throw new Error(json?.message || text || `http ${res.status}`)
      setOrder(json as Order)
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally { setLoading(false) }
  }

  // Авто‑обновление до терминального статуса
  useEffect(() => {
    if (!order?.id) return
    if (order.status && TERMINAL_STATUSES.has(order.status.toLowerCase())) return
    const t = setInterval(() => { void fetchOrder(order.id) }, 5000)
    return () => clearInterval(t)
  }, [order?.id, order?.status])

  return (
    <>
      <Header />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
        <h1>Статус заказа</h1>
        <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom: 12 }}>
          <input placeholder="ID заказа" value={id} onChange={e=>setId(e.target.value)} />
          <button onClick={()=>id && fetchOrder(id)} disabled={loading || !id}>Проверить</button>
          {id && (
            <button onClick={async()=>{
              try {
                const url = typeof window !== 'undefined' ? `${window.location.origin}/order-status?id=${encodeURIComponent(id)}` : ''
                await navigator.clipboard.writeText(url)
                alert('Ссылка скопирована в буфер обмена')
              } catch {}
            }}>Скопировать ссылку</button>
          )}
        </div>
        {receipt?.id === id && (
          <section>
            <h2>Заказ №{receipt.id} принят</h2>
            <p>Продавец {receipt.seller}</p>
            <p>Сумма {formatSaleAmount(receipt.total)}</p>
            <p>Принята версия условий {receipt.version}</p>
          </section>
        )}
        {loading && <p>Загрузка...</p>}
        {error && <p style={{ color:'#b00' }}>{error}</p>}
        {order && (
          <div style={{ padding: 12, border: '1px solid #e5e7eb', borderRadius: 8 }}>
            <div><strong>#{order.id}</strong></div>
            <div>Статус: {order.status || '—'}</div>
            <div>Сумма: {order.total != null ? order.total : '—'}</div>
          </div>
        )}
      </div>
    </>
  )
}


