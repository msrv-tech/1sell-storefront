---
id: PLAN-SF-056
repo: 1sell-storefront
title: E2E: add-to-cart → checkout с серверной корзиной
type: chore
priority: P1
size: M
plan_ref: PLAN-SF-056
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - E2E сценарий: добавить в корзину, изменить qty, применить купон, перейти к checkout
  - В логах API видно корректные вызовы /cart и /orders
checklist:
  - [x] Тестовый сценарий
  - [x] Фикстуры/seed (используются реальные данные через API)
status: done
---



