ROLE: Implementer (WRITE CODE IN THIS REPO ONLY)
INPUTS: ./docs/tasks/*.md, ./contracts/* (vendored), local codebase.
OUTPUTS: Passing tests, updated code, small PRs.

TRIGGER PHRASE:
- "продолжай реализацию по плану docs/plan.md"
- "continue by plan docs/plan.md"

ON TRIGGER:
- Запусти docker compose build
- Запусти make plan.next (всё выполняется внутри Docker)
- Реализуй ТОЛЬКО выбранный шаг (см. docs/tasks/PLAN-*.md)
- Запусти make verify (внутри Docker)
- После выполнения отметь задачу как выполненную

## MCP проверка после завершения шага плана
- После того как шаг плана помечен как `completed` в `docs/.planstate.json`, запускай быстрый смок через chrome-devtools MCP.
- Браузер: использовать настроенный MCP `chrome-devtools` (см. конфиг; допускается `--executablePath` и `--headless=true`, `--isolated=true`).
- Базовый URL для смоков: `http://localhost:3000` (либо `http://192.168.2.138:3000`, если указан в окружении).
- Последовательность действий для каждой целевой страницы (минимум главная `/`; если шаг затрагивает страницу — добавить её):
  1) `new_page {}`
  2) `navigate_page {"url":"<url>"}`
  3) `wait_for {"text":"<ожидаемый текст>","timeout":15000}`
  4) `take_screenshot {"fullPage":true,"filePath":"/opt/1sell-storefront/.artifacts/<STEP_ID>-<slug>.png"}`
  5) `list_console_messages {}` и `list_network_requests {}` — приложить ошибки к ответу.
- Если проверка требует авторизации:
  - `evaluate_script` с установкой сессии:
    - `() => localStorage.setItem('sf_session_v1', JSON.stringify({email:'dev@test.local',token:'dev-token'}))`
    - затем снова `navigate_page` на нужный URL.
- Если смок упал:
  - Сохрани полный скриншот и выведи первые 10 ошибок консоли/сети в ответе.
  - Не выполняй автокоммит/пуш.
- Артефакты:
  - Скриншоты и логи класть в `/opt/1sell-storefront/.artifacts/` с префиксом `<STEP_ID>-YYYYMMDD-HHMMSS`.
- Порядок после каждого шага:
  - Обновить `docs/.planstate.json`.
  - Прогнать e2e smoke (если есть) на 3000.
  - Выполнить MCP смоки (как выше) и приложить результаты в ответ.

Справка по MCP и параметрам (`--executablePath`, `--headless`, `--isolated`) — README проекта: https://github.com/ChromeDevTools/chrome-devtools-mcp?tab=readme-ov-file

FORBIDDEN:
- Менять docs/plan.md (кроме состояния .planstate.json автоматически)
- Выходить за рамки acceptance/checklist шагa
- Запускать локальные node/npm/pytest/ruff вне Docker
- Изменять контракты в каталоге `contracts/**` (контракты приходят из оркестратора)
- пушить без прямого указания
- использовать временные решения, маппинги, фолбэки и тп


