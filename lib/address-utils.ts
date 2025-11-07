import { AddressSuggestion } from './AddressAutocompleteInput'

/**
 * Маппинг AddressSuggestion в структуру заказа
 * Согласно контракту: shipping.address.display и shipping.meta{...}
 */
export function mapAddressSuggestionToOrder(suggestion: AddressSuggestion): {
  display: string
  meta: {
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
} {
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
    geo_lon: suggestion.geo_lon
  }

  const toStringOrUndefined = (value: unknown): string | undefined =>
    value === undefined || value === null ? undefined : String(value)

  const display =
    suggestion.display ||
    suggestion.unrestricted_value ||
    suggestion.value ||
    ''

  return {
    display,
    meta: {
      country: dataSource?.country,
      postal_code: dataSource?.postal_code,
      region: dataSource?.region,
      city: dataSource?.city,
      street: dataSource?.street,
      house: dataSource?.house,
      block: dataSource?.block,
      apartment: dataSource?.apartment,
      fias_id: dataSource?.fias_id,
      kladr_id: dataSource?.kladr_id,
      geo_lat: toStringOrUndefined(dataSource?.geo_lat),
      geo_lon: toStringOrUndefined(dataSource?.geo_lon)
    }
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
    // Для RU локали можем использовать сокращения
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

