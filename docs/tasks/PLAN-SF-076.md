---
id: PLAN-SF-076
repo: 1sell-storefront
title: Корзина на фронте: cookie-first через BFF, fallback cart_id
type: feature
priority: P0
size: M
plan_ref: PLAN-SF-076
spec_refs:
  - contracts/http/core.openapi.yaml#/paths/~1cart
  - contracts/http/core.openapi.yaml#/paths/~1cart~1items
contracts:
  - contracts/http/core.openapi.yaml#v0.1.28
acceptance:
  - В норме фронт не хранит cart_id; все операции через BFF серверные роуты с HttpOnly cookies
  - Без cookies (CDN/прокси) поддержан явный cart_id как query-параметр
  - После логина фронт не использует cart_id; корзина резолвится по пользователю
checklist:
  - [ ] Next.js API routes proxy для /cart/* (серверная сторона)
  - [ ] Клиент CartClient, не хранит токены/cart_id в JS
  - [ ] Fallback режим с cart_id в URL/SSR только при явной необходимости
status: backlog
---


