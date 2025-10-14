---
id: PLAN-SF-054
repo: 1sell-storefront
title: Логин/мердж корзины (guest → user)
type: feature
priority: P1
size: S
plan_ref: PLAN-SF-054
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - После логина корзина гостя мержится с пользовательской; UI обновляется
  - Тесты на сценарий guest→login
checklist:
  - [ ] Обработчик auth events
  - [ ] Логика merge через API
status: backlog
---



