import { useEffect, useState } from 'react'
import { documentLabels, SaleTerms, SaleTermsState } from '../lib/sale-terms'

export function useSaleTerms() {
  const [state, setState] = useState<SaleTermsState>()
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/meta/sale-terms', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(value => {
        if (!controller.signal.aborted) setState(value)
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ required: true, terms: null })
      })
    return () => controller.abort()
  }, [])
  return state
}

export function SellerTerms({ terms }: { terms: SaleTerms }) {
  const { seller, documents, version } = terms
  return (
    <section>
      <h2>Продавец и условия продажи</h2>
      <p>{seller.name} · ИНН {seller.inn} · ОГРН / ОГРНИП {seller.registrationNumber}</p>
      <p>{seller.address} · {seller.email}</p>
      <ul>
        {(Object.keys(documentLabels) as Array<keyof typeof documentLabels>).map(key => (
          <li key={key}><a href={documents[key]} target="_blank" rel="noopener noreferrer">{documentLabels[key]}</a></li>
        ))}
      </ul>
      <p>Версия условий {version}</p>
    </section>
  )
}

export function SaleTermsConsent({ accepted, onChange }: { accepted: boolean; onChange: (value: boolean) => void }) {
  return (
    <label>
      <input type="checkbox" checked={accepted} onChange={event => onChange(event.target.checked)} />
      Принимаю оферту и условия оплаты, доставки и возврата
    </label>
  )
}
