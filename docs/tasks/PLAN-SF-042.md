---
id: PLAN-SF-042
repo: 1sell-storefront
title: Account: история и детали заказа
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-042
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#/paths/~1orders/get
acceptance:
  - Список заказов с фильтрами; страница деталей; обработка ошибок
checklist:
  - [ ] Страницы /account/orders и details
---


