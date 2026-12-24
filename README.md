# Календарь звонков (продолжение)

[![hexlet-check](https://github.com/miterial/ai-for-developers-project-387/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/miterial/ai-for-developers-project-387/actions)

Интегрируйте работу агентов в GitHub проект

Учебный проект Хекслета: <https://ru.hexlet.io/programs/ai-for-developers>
Как это должно работать: <https://files.hexlet.app/a/2ipc5m>

MeetMe — общий календарь звонков: владелец публикует типы встреч, а гость без регистрации
бронирует свободный слот на ближайшие 14 дней. Рабочие часы владельца — понедельник–пятница,
09:00–18:00 по `Europe/Berlin`.

## Адреса работающего приложения

### Локально

Запустите backend и frontend в двух терминалах из корня репозитория:

```bash
mise install       # установить инструменты из mise.toml
mise run setup     # установить зависимости и Git-хуки
mise run backend   # backend: http://localhost:8080
mise run frontend  # frontend: http://localhost:5173
```

Открыть приложение в браузере: <http://localhost:5173>.

Проверка работоспособности API: <http://localhost:8080/api/health>.

Маршруты приложения:

- `/` — лендинг с переходом к бронированию.
- `/booking` — список типов встреч и бронирование слота гостем.
- `/admin` — создание типов встреч и их список.
- `/admin/meetings` — предстоящие бронирования владельца.

### На Render

Приложение развёрнуто на Render в Docker-контейнере и доступно по адресу:

Открыть приложение: <https://meetme-miterial.onrender.com/>.

Проверка работоспособности: <https://meetme-miterial.onrender.com/api/health>.

Сервис Render: `meetme-miterial` (workspace `My Workspace`), конфигурация описана в
`render.yaml`, сборка образа — в `Dockerfile`. На бесплатном тарифе сервис может засыпать
при неактивности, поэтому первый запрос после простоя может занять около минуты.
Деплой и управление сервисом доступны через Render MCP — инструкция в
[`docs/render-mcp.md`](docs/render-mcp.md).

## Стек

- Backend: Java 25 (Temurin), Spring Boot 4.2.0, Maven 3.10.3, H2 embedded.
- Frontend: Node.js 26.15.0, pnpm 12.29.0, Vite 8.4.2, React 19.3.1,
  TypeScript 7.0.2.
  - UI: Mantine 9.9.1, including `@mantine/schedule`, `@mantine/dates`,
    `@mantine/form` and `@mantine/notifications`.
- Контракт API: TypeSpec (`contract/main.tsp`), OpenAPI и TypeScript SDK генерируются
  командой `mise run generate`.

## Установка

Проект использует [mise](https://mise.jdx.dev/) для установки инструментов и
[hk](https://hk.jdx.dev/) для Git-хуков.

```bash
git clone https://github.com/miterial/ai-for-developers-project-387.git
cd ai-for-developers-project-387
mise install      # установить Java, Maven, Node.js, pnpm и остальные инструменты из mise.toml
mise run setup    # установить зависимости и Git-хуки
```

## Использование

Запустите приложение локально:

```bash
mise run backend   # http://localhost:8080
mise run frontend  # http://localhost:5173
```

Frontend на <http://localhost:5173> проксирует запросы `/api` на backend
<http://localhost:8080> (переопределяется переменной `MEETME_API_PROXY_TARGET`).

### Основной сценарий

1. Владелец календаря открывает `/admin` и создаёт тип встречи: название, описание и
   длительность от 1 до 540 минут. Все типы встреч используют общие рабочие часы
   владельца: понедельник–пятница, 09:00–18:00 по `Europe/Berlin`.
2. Гость заходит без регистрации на `/booking`, выбирает тип встречи, открывает
   календарь на ближайшие 14 дней, выбирает свободный слот и записывается, указав имя.
3. Владелец открывает `/admin/meetings` и видит предстоящие бронирования в часовом
   поясе `Europe/Berlin` (UTC+1 зимой, UTC+2 летом).

### Проверки

```bash
mise run lint           # проверить код бекенда и фронтенда
mise run test           # запустить тесты бекенда и фронтенда, включая проверки контракта
mise run generate       # собрать OpenAPI и клиентский SDK из TypeSpec-контракта
mise run check-contract # проверить сгенерированные артефакты и использование SDK
mise run test-e2e       # прогнать браузерный сценарий на реальных backend и frontend
mise run check          # запустить все проверки, как в CI
mise run fix            # применить безопасные автоисправления
```

`mise run check` — источник истины: он запускает линтер, проверку типов, API-тесты,
браузерный сценарий на реальном приложении, проверки workflow, Git-хуки и сканирование
секретов.

### Агент OpenCode в GitHub Actions

Воркфлоу [`.github/workflows/opencode.yml`](.github/workflows/opencode.yml) запускает
OpenCode по комментариям к GitHub Issues:

- событие: `issue_comment` с `types: [created]`; комментарии к pull request не обрабатываются;
- доверенные авторы: `OWNER`, `MEMBER`, `COLLABORATOR`; команды ботов игнорируются,
  поэтому недоверенные пользователи и fork PR не получают секреты;
- модель: `opencode/deepseek-v4.1-flash`, провайдер `opencode`; ключ хранится в
  секрете `OPENCODE_API_KEY`;
- CLI закреплён версией `@opencode/cli@2.6.7` в `.github/opencode/package-lock.json`
  и запускается через `opencode run --standalone` (вместо отдельного GitHub Action);
- на свежем раннере проектные скиллы восстанавливаются из `skills-lock.json` в
  `.agents/skills/`, а настройки GitHub Issues доступны из `docs/agents/`.

Команды вызова в начале комментария к issue:

- `/oc explain this issue` — объяснить issue;
- `/oc fix this issue` — реализовать исправление в новой ветке и открыть PR;
- `/opencode explain this issue`, `/opencode fix this issue` — то же самое;
- `/oc <запрос>` и `/opencode <запрос>` — произвольный запрос агенту.

Результат работы: комментарии и правки issue публикуются через `GITHUB_TOKEN`
(права задания: `contents: read`, `issues: write`, `pull-requests: read`).
Fine-grained токен `AGENT_GITHUB_TOKEN` используется для git-веток и pull request:
ему нужны права Contents: Read and write и Pull requests: Read and write; через
него работают git push и `gh pr create` (wrapper `.github/opencode/bin/gh`).
Запуски и логи видны в GitHub Actions в workflow `opencode`. У задания заданы
тайм-аут 60 минут и ограничение параллельных запусков по номеру issue. Перед
вызовом модели для команд, которые могут создать PR, проверяется лимит открытых
PR автора — не более 5; при превышении работа пропускается с комментарием к
issue, а запросы `/oc explain` и `/opencode explain` остаются доступны. Файловым
инструментам запрещён выход за репозиторий правилом `external_directory` в
`opencode.json`.

Команды `/oc` и `/opencode` в pull request обрабатывает отдельный workflow
`.github/workflows/opencode-pr.yml`: он слушает общие комментарии PR
(`issue_comment`) и построчные комментарии (`pull_request_review_comment`) от
доверенных не-бот авторов. До вызова модели задание `budget` считает попытки по
истории запусков Actions с `run_attempt` (право `actions: read`), включая
отмены, тайм-ауты и повторные запуски через Re-run; на один PR даётся 3 попытки,
и новый PR получает новый бюджет. Счётчик хранится в истории запусков, а не в
комментарии PR; администратор репозитория может изменить эту конфигурацию.
После исчерпания бюджета или ошибки отдельное задание `report` без модели
публикует причину (`limit_exhausted`, `timeout`, `infra` или `agent_failed`),
последний SHA, ссылку на логи и статус «нужен человек»; автоматический цикл
исправлений не запускается. Таймаут отдельного вызова — 60 минут, на публикацию
итога даётся отдельное время. Комментарии к PR публикуются через `GITHUB_TOKEN`,
а git push и операции `gh pr` агента используют `AGENT_GITHUB_TOKEN`.

#### Демонстрация исчерпания лимита

Сценарий отработан на PR #21
(<https://github.com/miterial/ai-for-developers-project-387/pull/21>). Три
запроса `/oc` были отменены после создания запусков — отмена расходует
попытку: [51618465381](https://github.com/miterial/ai-for-developers-project-387/actions/runs/51618465381),
[51618536250](https://github.com/miterial/ai-for-developers-project-387/actions/runs/51618536250)
и [51618605898](https://github.com/miterial/ai-for-developers-project-387/actions/runs/51618605898).
Четвёртый запрос `/oc` получил отказ до вызова модели: задание `budget`
насчитало 4 попытки из 3, задание `agent` было пропущено, а отдельное задание
`report` опубликовало комментарий
[#issuecomment-8038490692](https://github.com/miterial/ai-for-developers-project-387/pull/21#issuecomment-8038490692)
с причиной `limit_exhausted`, последним SHA
`c9ee2c89c3f73f0303f6e45e52ea18df57737e36`, ссылкой на логи
[51618670737](https://github.com/miterial/ai-for-developers-project-387/actions/runs/51618670737)
и статусом «нужен человек». Следующее действие выбирает человек; автоматический
цикл исправлений не запускается.

Автотриаж новых issue настроен в `.github/workflows/opencode-triage.yml`: он
запускается на `issues: [opened]` для доверенных не-бот авторов, использует
`opencode run` со скиллом `triage`, ограничен по времени и параллельности, и
пропускает тикеты с уже подготовленными метками (`ready-for-agent`, `needs-info`
и другими state-ролями). Тикеты, созданные через `GITHUB_TOKEN` агентом из
`opencode.yml`, событий GitHub Actions не запускают.

Независимое авторевью pull request настроено в
`.github/workflows/opencode-review.yml`: оно запускается на `pull_request`
(`opened`, `synchronize`, `reopened`, `ready_for_review`) для не-черновых PR
этого репозитория от владельца репозитория или `github-actions[bot]` (кроме
веток `release-please--`), читает критерии календаря из
[`REVIEW.md`](REVIEW.md), проверяет изменения и CI через `gh`/`git` в режиме
`--agent plan` с запретом правок и опасных shell-команд, а затем публикует
комментарий ревью. У задания есть `contents: read`, `issues: read`,
`actions: read`, `checks: read`, `statuses: read` и `pull-requests: write`,
тайм-аут 60 минут; новый запуск отменяет устаревшее ревью того же PR через
`concurrency` с `cancel-in-progress: true`, а сам вызов OpenCode ограничен
`timeout` 600 секунд. Шаблон PR
[`.github/pull_request_template.md`](.github/pull_request_template.md) требует
ссылки на исходное обращение, спецификацию, связанные тикеты и согласование
человеком, а также разделы с проверками, рисками и способом отката.

`quality.yml` запускает `mise run check` на `push` и `pull_request` и
загружает артефакт `browser-e2e-<head-sha>` с результатом браузерной проверки
и точным head SHA PR.

### Аудит скорости страницы календаря и issues

Воркфлоу [`.github/workflows/calendar-page-speed.yml`](.github/workflows/calendar-page-speed.yml)
объединяет два задания и запускается по расписанию (ежедневно) и вручную через
`workflow_dispatch`. У ручного запуска есть выбор режима `mode`: `live`
(обычное измерение Lighthouse) или `educational-simulated` (явно помеченный
учебный симулированный finding). Расписание включено, частота — не чаще раза в
сутки.

Задание `measure` находит URL приложения в README, при необходимости создаёт
синтетический тип встречи `Calendar speed check`, запускает Lighthouse для
страницы календаря и сохраняет HTML/JSON-отчёт и summary в артефакт запуска.
После измерения workflow проверяет пороги: проблема считается найденной, если
`Performance < 50` или `LCP > 4000 ms`. Для найденной проблемы workflow сначала
ищет существующую открытую issue с тем же заголовком и только при отсутствии
подходящей создаёт отдельную issue с доказательствами, предложенным действием и
ссылкой на текущий запуск. При повторной проблеме новая issue не создаётся:
обновление публикуется комментарием только при изменении сигнатуры находки.
Каждый запуск фиксируется в одной переиспользуемой issue
`Calendar page speed audit log`; неизменённое summary повторно не
комментируется. В режиме `educational-simulated` workflow не обращается к
приложению и не запускает Lighthouse, а формирует отчёт с `simulated: true`
(Performance 35, LCP 5.4 s), явно помечает его как учебный и создаёт/обновляет
отдельную учебную issue с тем же правилом дедупликации. Отчёты сохраняются
только в артефактах запуска и не коммитятся.

Задание `issue-audit` восстанавливает прежний `opencode-issue-audit`: оно
устанавливает OpenCode CLI и проектные скиллы, загружает открытые issues, затем
выполняет `opencode run` с инструкцией проверить issues без state-меток триажа
(`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`)
или с несколькими такими метками одновременно. Агент возвращает Markdown-отчёт
и ничего не меняет в репозитории; workflow сохраняет `report.md`,
`open-issues.json` и `agent-output.md` в артефакт `opencode-issue-audit-<run-id>`
и при наличии находок автоматически создаёт или обновляет отдельную issue
`Issue triage audit finding` с той же сигнатурной дедупликацией. При чистом
аудите отдельная issue не создаётся. Итог обоих заданий записывается в
`GITHUB_STEP_SUMMARY`. Workflow не создаёт ветки и PR; для работы с issues ему
выдано право `issues: write`.

#### Учебный запуск и подготовка нового прогона

- Ранее для учебного сценария использовался локальный симулированный отчёт
  `lighthouse-simulated.report.json` с пометкой `simulated: true`:
  `Performance = 35`, `LCP = 5.4 s`, не реальное измерение. Файл не коммитится и
  исключён в `.gitignore`.
- Учебная issue <https://github.com/miterial/ai-for-developers-project-387/issues/24>
  была создана вручную по этому симулированному отчёту.
- Ручной запуск `calendar-page-speed` на прежней версии workflow
  <https://github.com/miterial/ai-for-developers-project-387/actions/runs/51632073272>
  выполнил реальный Lighthouse: Performance 79, LCP 2.6 s, PASS; отчёт сохранён
  в артефакте `calendar-page-speed-51632073272`.
- Старый ручной запуск `opencode-issue-audit`
  <https://github.com/miterial/ai-for-developers-project-387/actions/runs/51625379060>
  сохранил `report.md` с выводом агента в артефакте
  `opencode-issue-audit-51625379060`.
- Объединённый workflow и режим `educational-simulated` подготовлены; новый
  ручной прогон ещё не выполнялся. Запуск: Actions → `calendar-page-speed` →
  `Run workflow` с `mode=live` для реального замера или
  `mode=educational-simulated` для учебного finding; повторный запуск того же
  режима не должен создавать дубли.

### Контракт API

REST API описан на TypeSpec в `contract/main.tsp`. Команда `mise run generate` обновляет
OpenAPI-документ `contract/openapi/meetme.openapi.yaml` и TypeScript SDK в
`frontend/src/api/generated/`. Сгенерированные файлы не редактируются вручную;
подробности — в [`docs/typespec-contract.md`](docs/typespec-contract.md).

### Деплой на Render

Сборка образа описана в `Dockerfile`: frontend собирается Vite и кладётся в ресурсы
backend, backend собирается Maven и запускается на JRE. Backend слушает порт из
переменной окружения `PORT` (`server.port: ${PORT:8080}` в `application.yml`),
health check — `/api/health`.

Docker-образ можно собрать и запустить локально:

```bash
docker build -t meetme .
docker run --rm -p 8080:8080 -e PORT=8080 meetme
```

Данные хранятся в файловой H2 `./data/booking` внутри контейнера. На бесплатном тарифе
Render диск эфемерный, поэтому данные не сохраняются при пересборке и перезапуске сервиса;
файловая H2 также допускает только один процесс backend.

---

### Личные выводы о работе GitHub-агента

Работа с GitHub-агентом OpenCode мне понравилась. Настройка разных workflow, токенов, разделение прав доступа было сложной частью,
но я вижу, как это можно использовать в проектах. Я не вычитывала code review (потому что я бекенд-разработчик, а правки были в основном во фронтенде),
мне понравилась сама автоматизация разных этапов разработки через actions.

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
