# План реализации

Ниже — атомарные шаги (≤ 2–3 часа каждый). Выполняем сверху вниз.

```yaml
step:
  id: PLAN-SF-001
  title: Каталог/поиск/фильтры (read-only)
  depends_on: []
  produces:
    - pages/index.tsx
    - lib/api.ts
    - __tests__/catalog.spec.ts
  contracts:
    - contracts/http/core.openapi.yaml#/paths/~1catalog~1products/get
  acceptance:
    - Список/карточка; фильтры; кеш; без PII
  checklist:
    - Клиент к публичному API
    - Страницы и компоненты
    - Тест smoke
```

```yaml
step:
  id: PLAN-SF-002
  title: Чекаут (создание заказа в ядре)
  depends_on: [PLAN-SF-001, CONTRACTS-ORDER-POST]
  produces:
    - pages/checkout.tsx
    - pages/api/checkout.ts
    - __tests__/checkout.spec.ts
  contracts:
    - contracts/http/core.openapi.yaml#/paths/~1orders/post
  acceptance:
    - Создаёт заказ; ответ по DTO Order; логирование события
  checklist:
    - Формы/валидация/UX
    - Серверный обработчик → Core API
    - E2E smoke
```
