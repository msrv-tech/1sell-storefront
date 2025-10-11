---
id: PLAN-SF-044
repo: 1sell-storefront
title: Каталог: сортировка и расширенные фильтры
type: feature
priority: P2
size: M
plan_ref: PLAN-SF-044
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#/paths/~1catalog~1products/get
acceptance:
  - Сортировка по цене/новизне; фильтры по цене/атрибутам; работа с API
checklist:
  - [ ] UI сортировки/фильтров, параметры запроса
---


