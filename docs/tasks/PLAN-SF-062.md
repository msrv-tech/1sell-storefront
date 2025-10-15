---
id: PLAN-SF-062
repo: 1sell-storefront
title: Изображения: домены next/image, плейсхолдеры и ошибки загрузки
type: chore
priority: P2
size: S
plan_ref: PLAN-SF-062
spec_refs:
  - specs/17_storefront-nextjs.md#изображения-товаров-frontend
acceptance:
  - Настроены домены next/image по `MEDIA_BASE_URL`
  - Плейсхолдеры для пустых/битых ссылок
  - Лёгкие снапшоты
checklist:
  - [ ] next.config.js images.domains
  - [ ] Компонент Image с fallback
status: backlog
---
