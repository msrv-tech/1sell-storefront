---
id: PLAN-SF-079
repo: 1sell-storefront
title: Guest UX: CTA после оплаты, passwordless вход, signed-link
type: feature
priority: P2
size: M
plan_ref: PLAN-SF-079
spec_refs:
  - contracts/http/core.openapi.yaml#/paths/~1orders
contracts:
  - contracts/http/core.openapi.yaml#v0.1.29
acceptance:
  - После успешной оплаты: «Создать аккаунт в 1 клик» (magic-link/OTP)
  - Альтернатива: «Войдёте позже» + выдача гостевой ссылки для трекинга
  - Повторная покупка: подсказка passwordless входа (маг‑ссылка/OTP/passkey)
checklist:
  - [ ] UI CTA на экране успеха
  - [ ] Генерация/обработка signed-link через BFF
  - [ ] Passwordless подсказки
status: backlog
---


EOF}
