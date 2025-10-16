---
id: PLAN-SF-064
repo: 1sell-storefront
title: Каталог: галерея варианта (Offer.images) и primary_image на листинге
type: feature
priority: P0
size: M
plan_ref: PLAN-SF-064
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#v0.1.12
acceptance:
  - Листинг показывает primary_image_url; фолбэк при отсутствии
  - Карточка варианта — галерея Offer.images и встраивание видео
  - Лёгкие тесты/снапшоты
checklist:
  - [ ] Обновить клиенты API/типы
  - [ ] Компоненты листинга/карточки
  - [ ] Тесты
status: backlog
---
