---
id: PLAN-SF-068
repo: 1sell-storefront
title: Спринт SF — Личный кабинет и вход (email OTP, Google, VK)
plan_ref: PLAN-SF-068
status: backlog
---

## Цели
- Обновить UI/UX входа и регистрации: email-OTP поток, OAuth Google/VK без заглушек.
- Экран подтверждения кода (OTP), обработка ошибок/повторов, таймер повторной отправки.
- Страницы кабинета: профиль, заказы (заглушка на данные), выход, привязка соц‑аккаунтов.

## Требования
- Формы: email → отправить код → ввод кода → вход; поддержка resend, блокировка после n ошибок.
- Кнопки «Войти через Google/VK»: полный redirect flow, обработка возврата по /account/oauth/callback.
- Хранение access токена — в памяти/BFF‑cookie по конфигу; обновление через refresh endpoint.
- Отображение /auth/me; обработка 401/403 (редирект на логин).

## Acceptance
- Пользователь может войти по email через код, без пароля; при неверном коде появляется ошибка; resend доступен по таймауту.
- Вход через Google/VK завершает авторизацию; новый пользователь создаётся автоматически.
- Кнопка «Выйти» очищает сессию; повторный вход работает.
- Lighthouse errors не блокируют (минимум — базовая доступность форм).

## Тех.
- Headless: никаких .env на фронте. Конфиг авторизации (режим AUTH_MODE, включённые провайдеры, API_BASE_URL, oauth client_ids) приходит от BFF/ядра:
  - GET /meta/auth-config — JSON с флагами и URL'ами; кэш на 60с.
  - либо SSR-инъекция window.__AUTH_CONFIG__.
- Хранение токенов: через BFF cookie HttpOnly; клиент не хранит ничего в localStorage.
- Страницы/компоненты: /account/index.tsx, /account/confirm.tsx, /account/oauth/callback.tsx, hooks/useAuth.ts.


