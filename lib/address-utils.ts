import type { AddressSuggestion } from '../components/AddressAutocompleteInput'

const META_KEYS = ['fias_id', 'kladr_id', 'geo_lat', 'geo_lon'] as const

const toStringOrUndefined = (value: unknown): string | undefined => {
  if (value === undefined || value === null) return undefined
  return String(value)
}

const stringOrEmpty = (value: string | null | undefined): string =>
  value == null ? '' : String(value)

const blankToNull = (value: string): string | null => {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

const cleanMeta = (meta: Record<string, any> | undefined | null): Record<string, any> => {
  const result: Record<string, any> = {}
  if (!meta) return result
  for (const key of Object.keys(meta)) {
    const val = meta[key]
    if (val === undefined || val === null) continue
    const strVal = String(val)
    if (strVal.trim().length === 0) continue
    result[key] = val
  }
  return result
}

export interface AddressFormValue {
  display: string
  country: string
  postal_code: string
  region: string
  city: string
  street: string
  house: string
  block: string
  apartment: string
  meta: Record<string, any>
  is_default: boolean
}

export interface UserAddress {
  id: string
  display: string
  country: string
  postal_code?: string | null
  region?: string | null
  city?: string | null
  street?: string | null
  house?: string | null
  block?: string | null
  apartment?: string | null
  meta?: Record<string, any> | null
  is_default?: boolean
  last_used_at?: string | null
  created_at?: string
  updated_at?: string
}

// CORE currently returns numeric IDs while the HTTP contract documents strings.
export function normalizeUserAddress(address: Omit<UserAddress, 'id'> & { id: string | number }): UserAddress {
  return { ...address, id: String(address.id) }
}

export interface MappedAddressSuggestion {
  display: string
  address: {
    country?: string
    postal_code?: string
    region?: string
    city?: string
    street?: string
    house?: string
    block?: string
    apartment?: string
  }
  meta: Record<string, any>
}

export function mapAddressSuggestionToAddress(
  suggestion: AddressSuggestion
): MappedAddressSuggestion {
  const dataSource = suggestion.data ?? {
    country: suggestion.country,
    postal_code: suggestion.postal_code,
    region: suggestion.region,
    city: suggestion.city,
    street: suggestion.street,
    house: suggestion.house,
    block: suggestion.block,
    apartment: suggestion.apartment,
    fias_id: suggestion.fias_id,
    kladr_id: suggestion.kladr_id,
    geo_lat: suggestion.geo_lat,
    geo_lon: suggestion.geo_lon,
  }

  const display =
    suggestion.display ||
    suggestion.unrestricted_value ||
    suggestion.value ||
    ''

  const address = {
    country: dataSource?.country || undefined,
    postal_code: dataSource?.postal_code || undefined,
    region: dataSource?.region || undefined,
    city: dataSource?.city || undefined,
    street: dataSource?.street || undefined,
    house: dataSource?.house || undefined,
    block: dataSource?.block || undefined,
    apartment: dataSource?.apartment || undefined,
  }

  const meta: Record<string, any> = {}
  for (const key of META_KEYS) {
    const value = (dataSource as any)?.[key] ?? (suggestion as any)?.[key]
    if (value !== undefined && value !== null && `${value}`.trim().length > 0) {
      meta[key] = toStringOrUndefined(value)
    }
  }

  return {
    display,
    address,
    meta,
  }
}

export function mapAddressSuggestionToOrder(suggestion: AddressSuggestion) {
  const mapped = mapAddressSuggestionToAddress(suggestion)
  return {
    display: mapped.display,
    meta: {
      ...mapped.address,
      ...mapped.meta,
    },
  }
}

export function addressFormValueToOrder(form: AddressFormValue) {
  const baseMeta = cleanMeta({
    country: form.country?.trim(),
    postal_code: form.postal_code?.trim(),
    region: form.region?.trim(),
    city: form.city?.trim(),
    street: form.street?.trim(),
    house: form.house?.trim(),
    block: form.block?.trim(),
    apartment: form.apartment?.trim(),
  })

  const extraMeta = cleanMeta(form.meta)

  return {
    display: form.display.trim(),
    meta: {
      ...baseMeta,
      ...extraMeta,
    },
  }
}

export function userAddressToOrder(address: UserAddress) {
  const baseMeta = cleanMeta({
    country: address.country,
    postal_code: address.postal_code,
    region: address.region,
    city: address.city,
    street: address.street,
    house: address.house,
    block: address.block,
    apartment: address.apartment,
  })

  const extraMeta = cleanMeta(address.meta as Record<string, any> | null | undefined)

  return {
    display: stringOrEmpty(address.display),
    meta: {
      ...baseMeta,
      ...extraMeta,
    },
  }
}

export function createEmptyAddressFormValue(defaultCountry = 'RU'): AddressFormValue {
  return {
    display: '',
    country: defaultCountry,
    postal_code: '',
    region: '',
    city: '',
    street: '',
    house: '',
    block: '',
    apartment: '',
    meta: {},
    is_default: false,
  }
}

export function addressSuggestionToFormValue(
  suggestion: AddressSuggestion,
  previous?: AddressFormValue,
  defaultCountry = 'RU'
): AddressFormValue {
  const base = previous ?? createEmptyAddressFormValue(defaultCountry)
  const mapped = mapAddressSuggestionToAddress(suggestion)

  return {
    ...createEmptyAddressFormValue(defaultCountry),
    ...Object.fromEntries(Object.entries(mapped.address).filter(([, value]) => value !== undefined)),
    display: mapped.display.trim(),
    country: mapped.address.country || defaultCountry,
    meta: { ...withoutSuggestionMeta(base.meta), ...mapped.meta },
    is_default: base.is_default,
  }
}

export function withoutSuggestionMeta(meta: AddressFormValue['meta']) {
  const { fias_id, kladr_id, geo_lat, geo_lon, geoLat, geoLon, ...rest } = meta
  return rest
}

export function userAddressToFormValue(
  address: UserAddress,
  defaultCountry = 'RU'
): AddressFormValue {
  const meta = cleanMeta(address.meta)
  return {
    display: stringOrEmpty(address.display),
    country: stringOrEmpty(address.country || defaultCountry),
    postal_code: stringOrEmpty(address.postal_code),
    region: stringOrEmpty(address.region),
    city: stringOrEmpty(address.city),
    street: stringOrEmpty(address.street),
    house: stringOrEmpty(address.house),
    block: stringOrEmpty(address.block),
    apartment: stringOrEmpty(address.apartment),
    meta,
    is_default: !!address.is_default,
  }
}

export function formValueToUserAddressPayload(form: AddressFormValue) {
  const payload: Record<string, any> = {
    display: form.display.trim(),
    country: form.country.trim(),
    postal_code: blankToNull(form.postal_code),
    region: blankToNull(form.region),
    city: blankToNull(form.city),
    street: blankToNull(form.street),
    house: blankToNull(form.house),
    block: blankToNull(form.block),
    apartment: blankToNull(form.apartment),
    is_default: !!form.is_default,
  }

  const meta = cleanMeta(form.meta)
  if (Object.keys(meta).length > 0) {
    payload.meta = meta
  }

  return payload
}

export function userAddressToSuggestion(address: UserAddress): AddressSuggestion {
  const meta = address.meta && typeof address.meta === 'object' ? address.meta : {}

  return {
    display: address.display,
    value: address.display,
    unrestricted_value: address.display,
    country: address.country,
    postal_code: address.postal_code ?? undefined,
    region: address.region ?? undefined,
    city: address.city ?? undefined,
    street: address.street ?? undefined,
    house: address.house ?? undefined,
    block: address.block ?? undefined,
    apartment: address.apartment ?? undefined,
    fias_id: (meta as any)?.fias_id ?? undefined,
    kladr_id: (meta as any)?.kladr_id ?? undefined,
    geo_lat: toStringOrUndefined((meta as any)?.geo_lat ?? (meta as any)?.geoLat),
    geo_lon: toStringOrUndefined((meta as any)?.geo_lon ?? (meta as any)?.geoLon),
    data: {
      country: address.country,
      postal_code: address.postal_code ?? undefined,
      region: address.region ?? undefined,
      city: address.city ?? undefined,
      street: address.street ?? undefined,
      house: address.house ?? undefined,
      block: address.block ?? undefined,
      apartment: address.apartment ?? undefined,
      fias_id: (meta as any)?.fias_id ?? undefined,
      kladr_id: (meta as any)?.kladr_id ?? undefined,
      geo_lat: toStringOrUndefined((meta as any)?.geo_lat ?? (meta as any)?.geoLat),
      geo_lon: toStringOrUndefined((meta as any)?.geo_lon ?? (meta as any)?.geoLon),
    },
  }
}

/**
 * Вспомогательная функция для форматирования адреса для отображения (RU локаль)
 */
export function formatAddressForDisplay(meta: {
  country?: string
  postal_code?: string
  region?: string
  city?: string
  street?: string
  house?: string
  block?: string
  apartment?: string
}): string {
  const parts: string[] = []

  if (meta.postal_code) parts.push(meta.postal_code)

  if (meta.country) {
    const countryLabel = meta.country === 'RU' ? 'Россия' : meta.country
    parts.push(countryLabel)
  }

  if (meta.region) parts.push(meta.region)
  if (meta.city) parts.push(`г. ${meta.city}`)

  const addressParts: string[] = []
  if (meta.street) addressParts.push(`ул. ${meta.street}`)
  if (meta.house) addressParts.push(`д. ${meta.house}`)
  if (meta.block) addressParts.push(`корп. ${meta.block}`)
  if (meta.apartment) addressParts.push(`кв. ${meta.apartment}`)

  if (addressParts.length > 0) {
    parts.push(addressParts.join(', '))
  }

  return parts.join(', ')
}
