---
id: PLAN-SF-059
repo: 1sell-storefront
title: Добавить favicon и базовую SEO/мета разметку
type: chore
priority: P2
size: S
plan_ref: PLAN-SF-059
spec_refs:
  - specs/17_storefront-nextjs.md
acceptance:
  - Favicon настроен, 404 по /favicon.ico исчез
  - Установлены базовые meta/og теги, логи Lighthouse без критичных замечаний
checklist:
  - [x] public/favicon.svg + fallback
  - [x] _document.tsx с базовыми meta тегами
  - [x] manifest.json обновлен
status: done
---

