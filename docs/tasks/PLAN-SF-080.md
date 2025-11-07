---
id: PLAN-SF-080
repo: 1sell-storefront
title: Checkout — одно поле адреса с автоподсказками (DaData, фича‑флаг)
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-080
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#/paths/~1meta~1address-config/get
  - contracts/http/core.openapi.yaml#/paths/~1utils~1address~1suggest/get
acceptance:
  - Страница /checkout использует ОДНО поле адреса с автоподсказками при enabled=true в /meta/address-config
  - Ввод (debounce 250–300 мс) вызывает /utils/address/suggest?q=...&country=RU, показывает выпадающий список, поддерживает клавиатуру/ARIA
  - Выбранная подсказка маппится в структуру заказа: shipping.address.display и shipping.meta{ country, postal_code, region, city, street, house, block, apartment, fias_id, kladr_id, geo_lat, geo_lon }
  - Фолбэк: если конфиг disabled=false или ошибки сети/429 — старая форма из нескольких полей
  - Rate-limit/ошибки: дружелюбные сообщения, повтор с backoff, без утечек ключей
  - Для RU локали формат отображения адреса корректный; i18n RU
  - E2E: выбор подсказки → заказ создаётся; unit: маппинг полей из AddressSuggestion
checklist:
  - [ ] Клиент: чтение /meta/address-config; фича‑флаг и провайдер=dadata
  - [ ] Компонент AddressAutocompleteInput (debounce, клавиатура, ARIA)
  - [ ] Вызовы /utils/address/suggest через BFF (без ключей на клиенте)
  - [ ] Маппинг AddressSuggestion → shipping.address.display + shipping.meta{...}
  - [ ] Фолбэк на многопольную форму при disabled/ошибках
  - [ ] Обработка 429 (RateLimit-* заголовки), сообщения пользователю
  - [ ] Тесты: unit (маппинг), интеграция (debounce, выбор), e2e (создание заказа)
status: backlog
---


