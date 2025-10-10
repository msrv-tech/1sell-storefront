import type { GetServerSideProps } from 'next'

type Props = { orderId: string; email: string; total: string }

export default function OrderConfirmationEmail({ orderId, email, total }: Props) {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 680, margin: '0 auto', padding: 16, border: '1px solid #eee' }}>
      <h2>Спасибо за заказ!</h2>
      <p>Здравствуйте, {email}.</p>
      <p>Ваш заказ <strong>{orderId}</strong> принят к обработке.</p>
      <p>Сумма к оплате: <strong>{total}</strong>.</p>
      <p>Вы можете просмотреть детали заказа в личном кабинете.</p>
      <hr />
      <p style={{ color: '#666' }}>Это предпросмотр шаблона письма, отправка не производится.</p>
    </div>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => {
  const orderId = typeof query.orderId === 'string' ? query.orderId : 'o-demo'
  const email = typeof query.email === 'string' ? query.email : 'user@example.com'
  const total = typeof query.total === 'string' ? query.total : '0'
  return { props: { orderId, email, total } }
}
