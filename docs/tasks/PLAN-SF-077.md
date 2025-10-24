---
id: PLAN-SF-077
repo: 1sell-storefront
title: Checkout UI: форма заказа, создание заказа через BFF
type: feature
priority: P0
size: M
plan_ref: PLAN-SF-077
spec_refs:
  - contracts/http/core.openapi.yaml#/paths/~1orders
contracts:
  - contracts/http/core.openapi.yaml#v0.1.29
acceptance:
  - Страница /checkout: валидируем поля, создаём заказ через серверный маршрут
  - Поддержка гостя и авторизованного, не хранить чувствительные данные в JS
  - Для авторизованного пользователя поле email не редактируется (берём из профиля)
  - Для гостя рядом с полем email показывать короткую ссылку «Войти» (passwordless)
  - Обработка ошибок и подсветка полей
checklist:
  - [ ] Next.js API route POST /api/checkout -> ядро
  - [ ] Клиентская форма + валидация
  - [ ] Переход на страницу статуса заказа
status: backlog
---


