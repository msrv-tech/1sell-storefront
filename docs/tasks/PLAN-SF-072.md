---
id: PLAN-SF-072
repo: 1sell-storefront
title: Переход на facets value_slug/label и кириллица в фильтрах
type: tech
priority: P0
size: M
plan_ref: PLAN-SF-072
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml#v0.1.25
acceptance:
  - Фронт использует value_slug для фильтров/URL, label для отображения
  - Поддержка кириллицы: правильное кодирование/декодирование, работа хлебных крошек/URL
  - Тесты e2e покрывают фильтрацию по кириллице (пример: «чёрный/chernyi»)
checklist:
  - [ ] Обновить клиент фасетов: парсить value_slug, value_label_ru
  - [ ] Рефактор URL-генерации фильтров на slug
  - [ ] Миграция состояния фильтров (если было хранение label)
  - [ ] Тесты e2e на кириллицу и навигацию по каталогу
status: backlog
---
