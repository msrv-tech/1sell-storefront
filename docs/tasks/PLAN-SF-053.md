---
id: PLAN-SF-053
repo: 1sell-storefront
title: Cart UI: CRUD через API (/cart, /cart/items)
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-053
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - Добавление/изменение/удаление позиций работает через API (idempotent)
  - Ререндер корзины и пересчёт итогов на ответе бэка
  - Обработка ошибок (нет остатков, неверный купон, и т.п.)
checklist:
  - [ ] Компоненты CartList/CartItem
  - [ ] Сервисный слой CartClient
  - [ ] Тесты компонентов/сервисов
status: backlog
---



