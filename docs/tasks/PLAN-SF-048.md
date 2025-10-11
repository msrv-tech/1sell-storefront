---
id: PLAN-SF-048
repo: 1sell-storefront
title: Клиент API: retry/backoff и трейсинг
type: chore
priority: P2
size: S
plan_ref: PLAN-SF-048
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - Ретраи с экспоненциальным backoff для 5xx/сетевых; trace_id в запросах
checklist:
  - [ ] Интерсептор retry и трейсинг
---


