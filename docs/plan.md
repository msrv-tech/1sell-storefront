# План реализации

Ниже — атомарные шаги (≤ 2–3 часа каждый). Выполняем сверху вниз.

```yaml
step:
  id: PLAN-SF-003
  title: Генерация типов из OpenAPI и API‑клиент
  task_ref: TASK-3001
  depends_on: []
  produces: []
  acceptance: []
```

```yaml
step:
  id: PLAN-SF-004
  title: Поиск/пагинация каталога (UI)
  task_ref: TASK-3002
  depends_on: []
  produces: []
  acceptance: []
```

```yaml
step:
  id: PLAN-SF-005
  title: Витрина офферов продукта
  task_ref: TASK-3003
  depends_on: []
  produces:
    - pages/product/[id].tsx
    - pages/api/catalog/offers.ts
    - __tests__/offers.spec.ts
  acceptance:
    - Переход из каталога в карточку товара
    - Отображение офферов по product_id
```

```yaml
step:
  id: PLAN-SF-006
  title: Обновление клиента под /products delta
  task_ref: TASK-3004
  depends_on: []
  produces: []
  acceptance: []
```
