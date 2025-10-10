export default function EmailsIndex() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <h1>Предпросмотр писем</h1>
      <ul>
        <li><a href="/emails/order-confirmation?orderId=o-123&email=user@example.com&total=1000">Подтверждение заказа</a></li>
      </ul>
    </div>
  )
}
