import type { GetServerSideProps } from 'next'

type Props = { id: string | null; email?: string | null }

export default function OrderPlaced({ id, email }: Props) {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <h1>Заказ оформлен</h1>
      {id ? (
        <>
          <p>Спасибо! Ваш заказ <strong>{id}</strong> успешно создан.</p>
          {email && <p>Подтверждение отправлено на <strong>{email}</strong>.</p>}
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <a href="/account#tab=orders"><button>К моим заказам</button></a>
            <a href="/"><button>На главную</button></a>
          </div>
        </>
      ) : (
        <>
          <p>Не удалось определить номер заказа.</p>
          <a href="/"><button>На главную</button></a>
        </>
      )}
    </div>
  )
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => {
  const id = typeof query.id === 'string' ? query.id : null
  const email = typeof query.email === 'string' ? query.email : null
  return { props: { id, email } }
}


