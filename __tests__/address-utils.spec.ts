import { addressSuggestionToFormValue, formValueToUserAddressPayload, userAddressToFormValue } from '../lib/address-utils'

test('подсказка передаёт структуру и метаданные CORE, заменяя поля предыдущего адреса', () => {
  const previous = userAddressToFormValue({
    id: '7', display: 'Старый адрес', country: 'RU', apartment: '44',
    is_default: true, meta: { fias_id: 'old', geo_lon: '1' },
  })
  const form = addressSuggestionToFormValue({
    display: 'Новый адрес', country: 'RU', postal_code: '630000', region: 'Новосибирская',
    city: 'Новосибирск', street: 'Ленина', house: '1', block: '2', fias_id: 'new', geo_lat: 0,
  }, previous)
  expect(formValueToUserAddressPayload(form)).toEqual({
    display: 'Новый адрес', country: 'RU', postal_code: '630000', region: 'Новосибирская',
    city: 'Новосибирск', street: 'Ленина', house: '1', block: '2', apartment: null,
    is_default: true, meta: { fias_id: 'new', geo_lat: '0' },
  })
})
