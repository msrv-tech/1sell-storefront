---
id: PLAN-SF-045
repo: 1sell-storefront
title: Продуктовая карточка: офферы, цены, добавление в корзину
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-045
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#/paths/~1catalog~1offers/get
acceptance:
  - Карточка товара показывает офферы/цены; можно добавить в корзину
checklist:
  - [ ] Витрина офферов и кнопки add-to-cart
---


