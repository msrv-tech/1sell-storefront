---
id: PLAN-SF-069
repo: 1sell-storefront
title: SF — Вход по email через OTP (headless)
plan_ref: PLAN-SF-069
status: backlog
---

### Задача
Сделать UI поток email→OTP: форма email, отправка кода, ввод кода, resend, ошибки.

### Требования
- Использовать `GET /meta/auth-config` и эндпоинты /auth/signup, /auth/confirm.
- Куки HttpOnly выставляет BFF; клиент не хранит токены в localStorage.
- Таймер resend и блокировка после n ошибок.

### Acceptance
- Успешный вход по коду; UX без заглушек; обработка 400/401.

