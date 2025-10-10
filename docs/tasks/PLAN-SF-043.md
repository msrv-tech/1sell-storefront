---
id: PLAN-SF-043
repo: 1sell-storefront
title: API клиент: обработка 401/429 и общие заголовки
type: chore
priority: P1
size: S
plan_ref: PLAN-SF-043
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - Единый перехватчик ошибок 401/429; X-Request-Id/Trace-Id добавляются к запросам
checklist:
  - [ ] Клиент/интерсепторы
---


