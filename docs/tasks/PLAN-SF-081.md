---
id: PLAN-SF-081
repo: 1sell-storefront
title: Адресная книга — управление адресами и выбор в чекауте (с автоподстановкой)
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-081
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml (CRUD адресов пользователя)
  - contracts/http/core.openapi.yaml#/paths/~1meta~1address-config/get
  - contracts/http/core.openapi.yaml#/paths/~1utils~1address~1suggest/get
acceptance:
  - В кабинете пользователя экран «Адреса»: список сохранённых адресов, добавление/редактирование/удаление, отметка по умолчанию
  - В чекауте для авторизованного пользователя — выбор адреса из списка + кнопка «Добавить адрес»
  - При добавлении/редактировании используется одно поле с автоподсказкой, если /meta/address-config.enabled=true (provider=dadata)
  - Выбранная подсказка маппится в Address форму (display + структурированные + meta) и отправляется в CORE CRUD
  - Фолбэк: при disabled/ошибках автоподсказок — ручной ввод полей
  - Удобство: клавиатура/ARIA, дебаунс 250–300 мс, обработка 429 и ошибок
  - E2E: создать/выбрать адрес → оформить заказ; unit: маппинг, интеграция: debounce/select
checklist:
  - [ ] Экран Account → Addresses: список/создание/редактирование/удаление, default toggle
  - [ ] Компонент AddressAutocompleteInput, чтение /meta/address-config, вызовы /utils/address/suggest
  - [ ] Формы: маппинг подсказки в Address (display, country, postal_code, region, city, street, house, block, apartment, meta)
  - [ ] Интеграция с чекаутом: селектор сохранённых адресов + добавление на лету
  - [ ] Обработка ошибок и 429; фолбэк на ручной ввод
  - [ ] Тесты: unit, интеграция, e2e
status: backlog
---


