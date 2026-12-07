import { useState, useEffect, useId, useRef, KeyboardEvent } from 'react'

export interface AddressSuggestion {
  value?: string
  unrestricted_value?: string
  display?: string
  data?: {
    country?: string
    postal_code?: string
    region?: string
    city?: string
    street?: string
    house?: string
    block?: string
    apartment?: string
    fias_id?: string
    kladr_id?: string
    geo_lat?: string
    geo_lon?: string
  }
  country?: string
  postal_code?: string
  region?: string
  city?: string
  street?: string
  house?: string
  block?: string
  apartment?: string
  fias_id?: string
  kladr_id?: string
  geo_lat?: string | number | null
  geo_lon?: string | number | null
}

export interface AddressAutocompleteInputProps {
  value: string
  onChange: (value: string) => void
  onSelect: (suggestion: AddressSuggestion) => void
  placeholder?: string
  disabled?: boolean
  error?: boolean
  country?: string
  onUnavailable?: (message: string) => void
  selectedSuggestion?: AddressSuggestion | null
}

function normalizeSuggestion(item: any): AddressSuggestion {
  if (!item || typeof item !== 'object') {
    return {
      value: typeof item === 'string' ? item : undefined,
      unrestricted_value: typeof item === 'string' ? item : undefined,
      display: typeof item === 'string' ? item : '',
      data: {}
    }
  }

  const displayCandidate =
    typeof item.display === 'string' && item.display.trim().length > 0
      ? item.display
      : typeof item.unrestricted_value === 'string' && item.unrestricted_value.trim().length > 0
        ? item.unrestricted_value
        : typeof item.value === 'string'
          ? item.value
          : ''

  const source: any = item.data ?? item ?? {}
  const toStringOrUndefined = (val: any) =>
    val === undefined || val === null ? undefined : String(val)

  const data = {
    country: source.country,
    postal_code: source.postal_code,
    region: source.region,
    city: source.city,
    street: source.street,
    house: source.house,
    block: source.block,
    apartment: source.apartment,
    fias_id: source.fias_id,
    kladr_id: source.kladr_id,
    geo_lat: toStringOrUndefined(source.geo_lat),
    geo_lon: toStringOrUndefined(source.geo_lon)
  }

  return {
    value: typeof item.value === 'string' ? item.value : undefined,
    unrestricted_value:
      typeof item.unrestricted_value === 'string' ? item.unrestricted_value : undefined,
    display: displayCandidate,
    data
  }
}

export function AddressAutocompleteInput({
  value,
  onChange,
  onSelect,
  placeholder = 'Адрес',
  disabled = false,
  error = false,
  country = 'RU',
  onUnavailable,
  selectedSuggestion = null
}: AddressAutocompleteInputProps) {
  const listId = useId()
  const [focused, setFocused] = useState(false)
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [isOpen, setIsOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const retryAt = useRef(0)

  useEffect(() => {
    const query = value.trim()
    if (!focused || disabled || selectedSuggestion || query.length < 2) return

    const controller = new AbortController()
    const unavailable = (message: string) => {
      setErrorMessage(message)
      onUnavailable?.(message)
    }
    const timer = setTimeout(async () => {
      if (Date.now() < retryAt.current) return
      setIsLoading(true)
      setErrorMessage(null)
      try {
        const url = new URL('/api/utils/address/suggest', window.location.origin)
        url.searchParams.set('q', query.slice(0, 256))
        url.searchParams.set('country', country)
        const response = await fetch(url.toString(), {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (response.status === 429) {
          const retryAfter = response.headers.get('Retry-After')
          const reset = response.headers.get('RateLimit-Reset')
          const now = Date.now()
          const time = retryAfter
            ? (/^\d+$/.test(retryAfter) ? now + Number(retryAfter) * 1000 : Date.parse(retryAfter))
            : reset ? Number(reset) * 1000 : NaN
          retryAt.current = Number.isFinite(time) && time > now ? time : now + 1000
          unavailable('Превышен лимит запросов подсказок. Введите адрес вручную.')
          return
        }
        if (!response.ok) throw new Error('address_suggest_failed')

        const data = await response.json()
        const items = Array.isArray(data) ? data : data?.suggestions
        if (!Array.isArray(items)) throw new Error('invalid_address_suggestions')
        if (controller.signal.aborted) return
        const options = items.map(normalizeSuggestion).filter(item => item.display)
        setSuggestions(options)
        setIsOpen(options.length > 0)
      } catch {
        if (!controller.signal.aborted) {
          unavailable('Сервис подсказок недоступен. Введите адрес вручную.')
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }, 275)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [value, focused, disabled, selectedSuggestion, country, onUnavailable])

  const close = () => {
    setSuggestions([])
    setIsOpen(false)
    setSelectedIndex(-1)
    setIsLoading(false)
  }

  const handleSelect = (suggestion: AddressSuggestion) => {
    const display = suggestion.display || suggestion.unrestricted_value || suggestion.value || ''
    setFocused(false)
    close()
    onChange(display)
    onSelect(suggestion)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || event.nativeEvent.isComposing) return
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setSelectedIndex(index => Math.min(index + 1, suggestions.length - 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setSelectedIndex(index => index < 0 ? suggestions.length - 1 : Math.max(0, index - 1))
        break
      case 'Enter':
        if (selectedIndex >= 0) {
          event.preventDefault()
          handleSelect(suggestions[selectedIndex])
        }
        break
      case 'Escape':
        event.preventDefault()
        close()
        break
    }
  }

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <div style={{ position: 'relative' }}>
        <input
          type="text"
          value={value}
          onChange={event => {
            close()
            setFocused(true)
            onChange(event.target.value)
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            close()
          }}
          placeholder={placeholder}
          disabled={disabled}
          role="combobox"
          aria-label={placeholder}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={isOpen ? listId : undefined}
          aria-activedescendant={
            isOpen && selectedIndex >= 0 ? `${listId}-${selectedIndex}` : undefined
          }
          style={{
            width: '100%',
            padding: 8,
            borderColor: error ? '#b00' : undefined,
            borderWidth: 1,
            borderStyle: 'solid'
          }}
        />
        {isLoading && (
          <div
            style={{
              position: 'absolute',
              right: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: 12,
              color: '#6b7280'
            }}
          >
            Загрузка...
          </div>
        )}
      </div>

      {errorMessage && (
        <div role="status" style={{ marginTop: 4, fontSize: 12, color: '#b00' }}>
          {errorMessage}
        </div>
      )}

      {isOpen && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            margin: 0,
            padding: 0,
            listStyle: 'none',
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: 4,
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            maxHeight: '300px',
            overflowY: 'auto',
            zIndex: 1000
          }}
        >
          {suggestions.map((suggestion, index) => {
            const displayValue = suggestion.display || suggestion.unrestricted_value || suggestion.value || ''
            const isSelected = index === selectedIndex
            return (
              <li
                key={index}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseDown={event => event.preventDefault()}
                onClick={() => handleSelect(suggestion)}
                onMouseEnter={() => setSelectedIndex(index)}
                style={{
                  padding: '8px 12px',
                  cursor: 'pointer',
                  backgroundColor: isSelected ? '#f3f4f6' : 'transparent',
                  borderBottom: index < suggestions.length - 1 ? '1px solid #e5e7eb' : 'none'
                }}
              >
                {displayValue}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

