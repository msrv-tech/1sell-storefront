---
id: PLAN-SF-051
repo: 1sell-storefront
title: Страница корзины: нормальный список товаров
type: feature
priority: P1
size: M
plan_ref: PLAN-SF-051
spec_refs:
  - specs/17_storefront-nextjs.md
contracts:
  - contracts/http/core.openapi.yaml
acceptance:
  - На /checkout отображается список позиций с названием/sku/кол-вом/ценой (если есть)
  - Можно изменять количество и удалять позиции; итоги: количество и сумма
  - Состояние синхронизируется с localStorage; перезагрузка не теряет корзину
  - Кнопки "Создать заказ" и "Оплата" активируются при непустой корзине
checklist:
  - [ ] Компонент CartList с элементом CartItem
  - [ ] Увеличение/уменьшение qty, удаление; пересчёт итогов
  - [ ] Хранение в контексте/zustand (или текущем стейте) + persist
  - [ ] Фолбэк для цены (если нет) — тире; структура для future price fetch
---


