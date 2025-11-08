import { useEffect, useState } from 'react'
import { AddressAutocompleteInput, AddressSuggestion } from './AddressAutocompleteInput'
import {
  AddressFormValue,
  createEmptyAddressFormValue,
  addressSuggestionToFormValue,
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

  useEffect(() => {
    if (initialValue) {
      setForm({ ...initialValue })
    } else {
      setForm(createEmptyAddressFormValue(defaultCountry))
    }
  }, [initialValue, defaultCountry])

  useEffect(() => {
    setSuggestion(initialSuggestion)
  }, [initialSuggestion])

  const handleSuggestionSelect = (value: AddressSuggestion) => {
    setSuggestion(value)
    setForm(prev => addressSuggestionToFormValue(value, prev, defaultCountry))
  }

  const handleAddressChange = (value: string) => {
    setForm(prev => ({ ...prev, display: value }))
    setSuggestion(null)
  }

  const handleTextFieldChange = (field: keyof Omit<AddressFormValue, 'is_default' | 'meta'>) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = event.target.value
      setForm(prev => ({
        ...prev,
        [field]: newValue,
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
    if (!form.country.trim()) {
      setError('Укажите страну')
      return
    }
    setError(null)
    await onSubmit(
      {
        ...form,
        display: form.display.trim(),
        country: form.country.trim(),
      },
      { suggestion },
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 8, marginTop: 12 }}>
      {useAutocomplete ? (
        <AddressAutocompleteInput
          value={form.display}
          onChange={handleAddressChange}
          onSelect={handleSuggestionSelect}
          placeholder="Введите адрес"
          disabled={isSubmitting}
          selectedSuggestion={suggestion}
        />
      ) : (
        <input
          value={form.display}
          onChange={e => handleAddressChange(e.target.value)}
          placeholder="Полный адрес"
          disabled={isSubmitting}
          style={{ padding: 8 }}
        />
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Страна</label>
          <input
            value={form.country}
            onChange={handleTextFieldChange('country')}
            placeholder="RU"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Индекс</label>
          <input
            value={form.postal_code}
            onChange={handleTextFieldChange('postal_code')}
            placeholder="123456"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Регион</label>
          <input
            value={form.region}
            onChange={handleTextFieldChange('region')}
            placeholder="Московская обл"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Город</label>
          <input
            value={form.city}
            onChange={handleTextFieldChange('city')}
            placeholder="Москва"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Улица</label>
          <input
            value={form.street}
            onChange={handleTextFieldChange('street')}
            placeholder="Тверская"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Дом</label>
          <input
            value={form.house}
            onChange={handleTextFieldChange('house')}
            placeholder="1"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Корпус</label>
          <input
            value={form.block}
            onChange={handleTextFieldChange('block')}
            placeholder="к1"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4 }}>Квартира</label>
          <input
            value={form.apartment}
            onChange={handleTextFieldChange('apartment')}
            placeholder="12"
            disabled={isSubmitting}
            style={{ padding: 8 }}
          />
        </div>
      </div>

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
        <div style={{ color: '#b00', fontSize: 13 }}>{error}</div>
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
