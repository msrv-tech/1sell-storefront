---
id: PLAN-SF-074
repo: 1sell-storefront
title: PDP — загрузка ProductDetail, оферов и рендер Markdown-описаний
type: feature
priority: P0
size: M
plan_ref: PLAN-SF-074
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#v0.1.28
acceptance:
  - Фронт запрашивает GET /catalog/products/{id}; при 404 — страница не найдена
  - Отдельно подгружаются оферы через GET /catalog/offers?product_id=...; обновление UI при выборе варианта
  - Описания рендерятся из description_html; Markdown нигде не хранится на фронте
  - Атрибуты товара и выбранного офера показаны как в `PLAN-SF-073`
  - Ленивая загрузка отзывов через /catalog/products/{id}/reviews с курсором
  - Адаптивность и доступность; базовый кэш (ISR/SSG) 60с
checklist:
  - [ ] Клиент для ProductDetail и Reviews
  - [ ] Интеграция с существующим PDP и выбором варианта
  - [ ] Рендер HTML-описаний с безопасной очисткой на клиенте (дополнительно)
  - [ ] E2E на 404, корректный рендер и навигацию
status: backlog
---


