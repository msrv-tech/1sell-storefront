---
id: PLAN-SF-058
repo: 1sell-storefront
title: CartClient и UI: ETag/If-Match, ошибки и нотификации
type: feature
priority: P0
size: M
plan_ref: PLAN-SF-058
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - CartClient реализует вызовы /cart, /cart/items с поддержкой ETag/If-Match
  - UI корректно показывает ошибки (нет остатков, конфликт версии, нет прав)
  - Нотификации в регион "Уведомления" при ошибках; тесты компонентов
checklist:
  - [x] CartClient (hooks/services) с ETag/If-Match
  - [x] Обработка 401/403/409/422 с нотификациями
  - [x] Тесты компонентов
status: done
---

