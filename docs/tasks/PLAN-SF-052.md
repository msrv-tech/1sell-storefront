---
id: PLAN-SF-052
repo: 1sell-storefront
title: Интеграция с серверной корзиной: хранить только cart_id
type: feature
priority: P1
size: S
plan_ref: PLAN-SF-052
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - На клиенте хранится только cart_id (и/или guest_token cookie), без цен/PII
  - Гидратация корзины через GET /cart
  - Тесты на персист после перезагрузки
checklist:
  - [ ] CartClient + стор
  - [ ] Миграция localStorage → cart_id
status: backlog
---



