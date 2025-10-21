---
id: PLAN-SF-070
repo: 1sell-storefront
title: SF — OAuth Google/VK: redirect flow
plan_ref: PLAN-SF-070
status: backlog
---

### Задача
Добавить кнопки входа через Google и VK с полным redirect‑потоком без заглушек.

### Требования
- Страницы: /account/oauth/callback, обработка ошибок и state.
- Автолинковка пользователя по email при возврате.

### Acceptance
- Успешный вход для обоих провайдеров; возврат в кабинет.

