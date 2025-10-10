---
id: PLAN-SF-041
repo: 1sell-storefront
title: Auth guard/redirects + хранение токена, logout
type: feature
priority: P1
size: S
plan_ref: PLAN-SF-041
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#/paths/~1auth~1login/post
acceptance:
  - Защищённые страницы требуют авторизации; logout очищает токены
checklist:
  - [ ] Контекст/guard; редиректы; logout
---


