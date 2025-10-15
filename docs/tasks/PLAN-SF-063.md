---
id: PLAN-SF-063
repo: 1sell-storefront
title: Галерея варианта (Offer.images) и видео‑превью (Product/Offer.videos)
type: feature
priority: P2
size: M
plan_ref: PLAN-SF-063
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#v0.1.10
acceptance:
  - Галерея изображений варианта с превью и зумом
  - Видео карточки товара воспроизводится через внешние плееры
  - Фолбэк при отсутствии медиа
checklist:
  - [ ] Компонент Gallery
  - [ ] Встраивание видео
  - [ ] Снапшоты
status: backlog
---
