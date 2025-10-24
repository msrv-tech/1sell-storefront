---
id: PLAN-SF-078
repo: 1sell-storefront
title: Оплата: интеграция с эмулятором, статусы paid/failed
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-078
spec_refs:
  - contracts/http/core.openapi.yaml#/paths/~1orders
contracts:
  - contracts/http/core.openapi.yaml#v0.1.29
acceptance:
  - Кнопки оплаты/подтверждения в UI, переход статусов
  - Обновление заказа в UI при webhook/поллинге
  - E2E сценарий оформления и оплаты
checklist:
  - [ ] API routes для оплаты
  - [ ] Страницы статуса заказа
  - [ ] E2E happy-path
status: backlog
---


