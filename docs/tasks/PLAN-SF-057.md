---
id: PLAN-SF-057
repo: 1sell-storefront
title: Cart API интеграция: маршруты /api/cart (proxy → core)
type: feature
priority: P0
size: M
plan_ref: PLAN-SF-057
spec_refs:
  - specs/17_storefront-nextjs.md
  - specs/19_storefront-entitlements.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - /api/cart и /api/cart/items проксируют в ядро согласно OAS 0.1.7
  - Обрабатываются 401/403/409/422; ETag пробрасывается, If-Match поддержан
  - 405/404 не возникает; юнит/интеграционные тесты Next.js API routes
checklist:
  - [ ] Next.js API routes (GET/POST /api/cart, POST/PATCH/DELETE /api/cart/items)
  - [ ] Проксирование заголовков Idempotency-Key/ETag/If-Match
  - [ ] Тесты
status: backlog
---

