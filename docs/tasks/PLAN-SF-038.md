---
id: PLAN-SF-038
repo: 1sell-storefront
title: Checkout: форма адрес/контакты + POST /orders
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-038
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#/paths/~1orders/post
acceptance:
  - Валидированные поля адреса/контактов; заказ создаётся; обработка ошибок
checklist:
  - [ ] Форма/валидации
  - [ ] Вызов API и обработка ошибок по OAS
---


