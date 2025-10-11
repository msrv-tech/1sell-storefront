import type { GetServerSideProps } from 'next'

type Order = { id: string; status?: string; total?: number; items?: Array<{ sku?: string; offer_id?: string; qty?: number; price?: number }> }

type Props = { order: Order | null }

export default function OrderDetailsPage({ order }: Props) {
  if (!order) {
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
      <h1>Заказ #{order.id}</h1>
      <div style={{ marginBottom: 12, color: '#555' }}>Статус: {order.status || '—'}; Сумма: {order.total ?? '—'}</div>
      <h2 style={{ marginTop: 0 }}>Товары</h2>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {(order.items || []).map((it, idx) => (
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


