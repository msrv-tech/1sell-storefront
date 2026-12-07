import { useState } from 'react'
import { AddressAutocompleteInput, AddressSuggestion } from './AddressAutocompleteInput'
import {
  AddressFormValue,
  createEmptyAddressFormValue,
  addressSuggestionToFormValue,
  withoutSuggestionMeta,
} from '../lib/address-utils'

interface AddressFormProps {
  initialValue?: AddressFormValue
  initialSuggestion?: AddressSuggestion | null
  useAutocomplete: boolean
  defaultCountry?: string
  submitLabel?: string
  isSubmitting?: boolean
  onSubmit: (value: AddressFormValue, ctx: { suggestion: AddressSuggestion | null }) => Promise<void> | void
  onCancel?: () => void
}

export function AddressForm({
  initialValue,
  initialSuggestion = null,
  useAutocomplete,
  defaultCountry = 'RU',
  submitLabel = 'Сохранить',
  isSubmitting = false,
  onSubmit,
  onCancel,
}: AddressFormProps) {
  const [form, setForm] = useState<AddressFormValue>(() =>
    initialValue ? { ...initialValue } : createEmptyAddressFormValue(defaultCountry),
  )
  const [suggestion, setSuggestion] = useState<AddressSuggestion | null>(initialSuggestion)
  const [error, setError] = useState<string | null>(null)

  const [manual, setManual] = useState(false)
  const [providerError, setProviderError] = useState<string | null>(null)
  const autocomplete = useAutocomplete && !manual && !providerError

  const handleSuggestionSelect = (value: AddressSuggestion) => {
    setSuggestion(value)
    setForm(prev => addressSuggestionToFormValue(value, prev, defaultCountry))
  }

  const handleAddressChange = (value: string) => {
    setForm(prev => ({
      ...(autocomplete
        ? { ...createEmptyAddressFormValue(defaultCountry), is_default: prev.is_default }
        : prev),
      display: value,
      meta: withoutSuggestionMeta(prev.meta),
    }))
    setSuggestion(null)
  }

  const handleTextFieldChange = (field: keyof Omit<AddressFormValue, 'is_default' | 'meta'>) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = event.target.value
      setForm(prev => ({
        ...prev,
        [field]: newValue,
        meta: withoutSuggestionMeta(prev.meta),
      }))
    }

  const handleDefaultToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, is_default: event.target.checked }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.display.trim()) {
      setError('Введите полный адрес')
      return
    }
    if (autocomplete && !suggestion) {
      setError('Выберите подсказку или введите адрес вручную')
      return
    }
    if (!form.country.trim()) {
      setError('Укажите страну')
      return
    }
    setError(null)
    try {
      await onSubmit({ ...form, display: form.display.trim(), country: form.country.trim() }, { suggestion })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось сохранить адрес')
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 8, marginTop: 12 }}>
      {autocomplete ? (
        <>
          <AddressAutocompleteInput
            value={form.display}
            onChange={handleAddressChange}
            onSelect={handleSuggestionSelect}
            placeholder="Введите адрес"
            disabled={isSubmitting}
            selectedSuggestion={suggestion}
            country={defaultCountry}
            onUnavailable={setProviderError}
          />
          <button type="button" onClick={() => setManual(true)} disabled={isSubmitting}>
            Ввести адрес вручную
          </button>
        </>
      ) : (
        <input
          value={form.display}
          onChange={e => handleAddressChange(e.target.value)}
          placeholder="Полный адрес"
          aria-label="Полный адрес"
          disabled={isSubmitting}
          style={{ padding: 8 }}
        />
      )}

      {providerError && <div role="status">{providerError}</div>}
      {!autocomplete && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
          {([
            ['country', 'Страна'],
            ['postal_code', 'Индекс'],
            ['region', 'Регион'],
            ['city', 'Город'],
            ['street', 'Улица'],
            ['house', 'Дом'],
            ['block', 'Корпус'],
            ['apartment', 'Квартира'],
          ] as const).map(([field, label]) => (
            <label key={field} style={{ display: 'grid', gap: 4 }}>
              {label}
              <input
                value={form[field]}
                onChange={handleTextFieldChange(field)}
                disabled={isSubmitting}
                style={{ padding: 8 }}
              />
            </label>
          ))}
        </div>
      )}

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
        <input
          type="checkbox"
          checked={!!form.is_default}
          onChange={handleDefaultToggle}
          disabled={isSubmitting}
        />
        Сделать адресом по умолчанию
      </label>

      {error && (
        <div role="alert" style={{ color: '#b00', fontSize: 13 }}>{error}</div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Сохранение...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={isSubmitting}>
            Отмена
          </button>
        )}
      </div>
    </form>
  )
}
