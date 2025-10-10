---
id: PLAN-SF-037
repo: 1sell-storefront
title: Корзина: хранение/пересчёт/валидации
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-037
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - Корзина хранится в localStorage; корректный пересчёт; валидации qty
checklist:
  - [ ] Добавление/удаление/изменение
  - [ ] Персист/гидратация
---


