---
id: PLAN-SF-066
repo: 1sell-storefront
title: Динамические фильтры: фасеты и метаданные атрибутов
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-066
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#v0.1.13
acceptance:
  - Фронт читает /catalog/facets и строит фильтры без хардкода
  - Не хранит справочники; использует метаданные/фасеты
  - Тесты UI фильтров
checklist:
  - [ ] Клиент фасетов
  - [ ] Генерация UI фильтров
  - [ ] Тесты
status: backlog
---
