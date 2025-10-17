---
id: PLAN-SF-067
repo: 1sell-storefront
title: Дерево категорий и URL каталога (/catalog/...)
type: feature
priority: P0
size: M
plan_ref: PLAN-SF-067
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#v0.1.15
acceptance:
  - Компонент дерева с раскрытием/сворачиванием, загрузка из /catalog/categories/tree
  - Маршруты вида /catalog/obuv/muzhskaya-obuv/krossovki с хлебными крошками
  - Релевантные фильтры (фасеты) для выбранной категории
checklist:
  - [ ] Клиент категорий/фасетов
  - [ ] Роутинг каталога
  - [ ] Компонент Tree
status: backlog
---
