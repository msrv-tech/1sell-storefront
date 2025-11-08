import { useState, useEffect, useCallback, useRef, KeyboardEvent } from 'react'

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
  selectedSuggestion?: AddressSuggestion | null
}

export function AddressAutocompleteInput({
  value,
  onChange,
  onSelect,
  placeholder = 'Адрес',
  disabled = false,
  error = false,
  country = 'RU',
  selectedSuggestion = null
}: AddressAutocompleteInputProps) {
  const [query, setQuery] = useState(value)
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [isOpen, setIsOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLUListElement>(null)
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)
  const retryCountRef = useRef(0)
  const currentQueryRef = useRef(value)
  const skipNextFetchRef = useRef(false)

  // Debounce функция для запросов
  const debounce = useCallback((fn: () => void, delay: number) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(fn, delay)
  }, [])

const normalizeSuggestion = useCallback((item: any): AddressSuggestion => {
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
  }, [])

  const humanizeErrorMessage = useCallback((raw: string): string => {
    const normalized = raw?.toString().trim().toLowerCase()
    if (!normalized) return raw

    if (normalized.includes('internal_server_error')) {
      return 'Сервис подсказок временно недоступен. Попробуйте позже или введите адрес вручную.'
    }

    if (normalized === 'authentication_required') {
      return 'Сервис подсказок требует авторизации. Войдите заново и попробуйте ещё раз.'
    }

    if (normalized === 'core api unavailable') {
      return 'Сервис подсказок Core API недоступен. Попробуйте позже.'
    }

    return raw
  }, [])

  // Функция для запроса подсказок с обработкой ошибок и rate-limit
  const fetchSuggestions = useCallback(async (searchQuery: string) => {
    if (!searchQuery || searchQuery.trim().length < 3) {
      setSuggestions([])
      setIsOpen(false)
      return
    }

    setIsLoading(true)
    setErrorMessage(null)

    try {
      const url = new URL('/api/utils/address/suggest', window.location.origin)
      url.searchParams.set('q', searchQuery)
      url.searchParams.set('country', country)

      const response = await fetch(url.toString(), {
        headers: {
          'Accept': 'application/json'
        }
      })

      // Обработка rate-limit (429)
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After')
        const rateLimitReset = response.headers.get('RateLimit-Reset')
        
        let delay = 1000
        if (retryAfter) {
          delay = parseInt(retryAfter, 10) * 1000
        } else if (rateLimitReset) {
          const resetTime = parseInt(rateLimitReset, 10)
          const now = Math.floor(Date.now() / 1000)
          delay = Math.max(0, resetTime - now) * 1000
        } else {
          // Экспоненциальный backoff
          delay = Math.min(1000 * Math.pow(2, retryCountRef.current), 10000)
        }

        retryCountRef.current += 1
        setErrorMessage(`Превышен лимит запросов. Повтор через ${Math.ceil(delay / 1000)} сек.`)

        // Повтор запроса с задержкой
        setTimeout(() => {
          if (currentQueryRef.current === searchQuery) {
            void fetchSuggestions(searchQuery)
          }
        }, delay)
        return
      }

      retryCountRef.current = 0

      if (!response.ok) {
        const errorText = await response.text()
        let errorMsg = `Ошибка ${response.status}`
        try {
          const errorData = JSON.parse(errorText)
          // Обрабатываем разные форматы ошибок
          if (typeof errorData === 'string') {
            errorMsg = errorData
          } else if (errorData?.error) {
            if (typeof errorData.error === 'string') {
              errorMsg = errorData.error
            } else if (errorData.error?.message) {
              errorMsg = errorData.error.message
            } else if (errorData.error?.code) {
              errorMsg = `${errorData.error.code}: ${errorData.error.message || 'Ошибка запроса'}`
            }
          } else if (errorData?.message) {
            errorMsg = errorData.message
          }
        } catch {
          // Если не JSON, используем текст ошибки или статус
          errorMsg = errorText || errorMsg
        }
        throw new Error(humanizeErrorMessage(errorMsg))
      }

      const data = await response.json()
      const suggestionsListRaw = Array.isArray(data) ? data : (data.suggestions || [])
      const normalizedSuggestions = suggestionsListRaw.map(normalizeSuggestion)

      setSuggestions(normalizedSuggestions)
      setIsOpen(normalizedSuggestions.length > 0)
      setSelectedIndex(-1)
    } catch (err: any) {
      console.error('Address suggest error:', err)
      let errorMsg = 'Не удалось загрузить подсказки'
      if (err instanceof Error) {
        errorMsg = humanizeErrorMessage(err.message)
      } else if (typeof err === 'string') {
        errorMsg = humanizeErrorMessage(err)
      } else if (err?.error) {
        errorMsg = humanizeErrorMessage(typeof err.error === 'string' ? err.error : 'Ошибка запроса')
      }
      setErrorMessage(errorMsg)
      setSuggestions([])
      setIsOpen(false)
    } finally {
      setIsLoading(false)
    }
  }, [country, normalizeSuggestion, humanizeErrorMessage])

  // Синхронизация query с value
  useEffect(() => {
    const safeValue = typeof value === 'string' ? value : ''
    setQuery(safeValue)
    currentQueryRef.current = safeValue
  }, [value])

  useEffect(() => {
    if (!selectedSuggestion) return

    const displayValue =
      selectedSuggestion.display ||
      selectedSuggestion.unrestricted_value ||
      selectedSuggestion.value ||
      ''

    skipNextFetchRef.current = true
    setQuery(displayValue)
    currentQueryRef.current = displayValue
    setSuggestions([])
    setIsOpen(false)
  }, [selectedSuggestion])

  // Debounce для запросов подсказок
  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false
      return
    }

    const normalizedQuery = typeof query === 'string' ? query.trim() : ''
    if (normalizedQuery.length < 3) {
      setSuggestions([])
      setIsOpen(false)
      return
    }

    debounce(() => {
      void fetchSuggestions(normalizedQuery)
    }, 275) // 250-300 мс как указано в плане

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [query, debounce, fetchSuggestions])

  // Обработка ввода
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setQuery(newValue)
    currentQueryRef.current = newValue
    onChange(newValue)
    setIsOpen(false)
    setSelectedIndex(-1)
    // Запрос будет выполнен через useEffect с debounce
  }

  // Обработка выбора подсказки
  const handleSelect = (suggestion: AddressSuggestion) => {
    const displayValue = suggestion.display || suggestion.unrestricted_value || suggestion.value || ''
    skipNextFetchRef.current = true
    setQuery(displayValue)
    currentQueryRef.current = displayValue
    onChange(displayValue)
    setSuggestions([])
    setIsOpen(false)
    setSelectedIndex(-1)
    onSelect(suggestion)
  }

  // Обработка клавиатуры
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault()
      }
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1))
        break
      case 'Enter':
        e.preventDefault()
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleSelect(suggestions[selectedIndex])
        }
        break
      case 'Escape':
        e.preventDefault()
        setIsOpen(false)
        setSelectedIndex(-1)
        break
    }
  }

  // Обработка фокуса
  const handleFocus = () => {
    if (suggestions.length > 0) {
      setIsOpen(true)
    }
  }

  const handleBlur = () => {
    // Задержка для обработки клика по подсказке
    setTimeout(() => {
      setIsOpen(false)
      setSelectedIndex(-1)
    }, 200)
  }

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls="address-suggestions"
          aria-activedescendant={
            selectedIndex >= 0 ? `address-suggestion-${selectedIndex}` : undefined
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
        <div style={{ marginTop: 4, fontSize: 12, color: '#b00' }}>
          {errorMessage}
        </div>
      )}

      {isOpen && suggestions.length > 0 && (
        <ul
          ref={dropdownRef}
          id="address-suggestions"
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
                id={`address-suggestion-${index}`}
                role="option"
                aria-selected={isSelected}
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

