---
id: PLAN-SF-061
repo: 1sell-storefront
title: Каталог: использовать min_price и Offer.price из API
type: feature
priority: P0
size: S
plan_ref: PLAN-SF-061
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#v0.1.8
acceptance:
  - Листинг товаров показывает min_price
  - Карточка/вариант показывает Offer.price
  - Отрисовка устойчива при отсутствии цены
checklist:
  - [x] Обновить клиент API типов
  - [x] Витрина каталога и карточки товара
  - [x] Лёгкие тесты/снапшоты
status: done
---
