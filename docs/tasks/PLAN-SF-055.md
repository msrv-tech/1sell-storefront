---
id: PLAN-SF-055
repo: 1sell-storefront
title: Промокоды в UI корзины
type: feature
priority: P2
size: S
plan_ref: PLAN-SF-055
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - Поле ввода купона, отправка POST /cart/apply-coupon, отображение скидки/ошибок
  - Тесты UX
checklist:
  - [ ] Компонент CouponForm
  - [ ] Интеграция с CartClient
status: backlog
---



