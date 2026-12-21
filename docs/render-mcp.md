# Render MCP в OpenCode

Проектная конфигурация Render MCP лежит в корне репозитория в файле `opencode.json`.
Она подключает удалённый сервер `https://mcp.render.com/mcp` к OpenCode и не содержит
секретов: ключ передаётся только через переменную окружения `RENDER_API_KEY`.

```json
{
  "mcp": {
    "servers": {
      "render": {
        "type": "remote",
        "url": "https://mcp.render.com/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:RENDER_API_KEY}"
        }
      }
    }
  }
}
```

## Подключение

1. Создайте API-ключ в настройках аккаунта Render:
   [Dashboard → Account Settings → API Keys](https://dashboard.render.com/u/settings?add-api-key).
   Выберите минимально необходимый доступ к workspace.

2. Задайте переменную окружения `RENDER_API_KEY` в том окружении, из которого
   запускается OpenCode.

   Bash:

   ```bash
   export RENDER_API_KEY="<your-api-key>"
   ```

   PowerShell:

   ```powershell
   $env:RENDER_API_KEY = "<your-api-key>"
   ```

   Для постоянного хранения в Windows используйте `setx RENDER_API_KEY "<your-api-key>"`
   и откройте новый терминал (или перезапустите приложение, из которого запускается
   OpenCode, чтобы оно унаследовало переменную).

3. Если OpenCode уже был запущен до появления переменной окружения, перезапустите
   процесс OpenCode: конфигурация перечитывается на лету, а переменные окружения
   наследуются только при старте процесса.

4. Проверьте подключение:

   ```bash
   opencode mcp list
   ```

   Сервер `render` должен быть в состоянии `connected`. В интерактивном режиме список
   серверов доступен по команде `/mcps`.

5. Выберите рабочее пространство Render, например запросом
   `Set my Render workspace to <workspace-name>`. Если `list_services` возвращает пустой
   список, сначала проверьте выбранный workspace и права созданного API-ключа.

## Вариант с OAuth

Если API-ключ не нужен, замените блок `render` в `opencode.json` на подключение без
заголовка и без `oauth: false`:

```json
{
  "mcp": {
    "servers": {
      "render": {
        "type": "remote",
        "url": "https://mcp.render.com/mcp"
      }
    }
  }
}
```

После этого выполните `/mcps`, выберите `render` и войдите в аккаунт Render через
браузер. OAuth-токены OpenCode хранит вне репозитория.

## Безопасность

- Не вставляйте реальный ключ в `opencode.json`, не коммитьте его и не пересылайте в
  чат агента. В репозитории должна оставаться только ссылка `{env:RENDER_API_KEY}`.
- Render MCP может менять переменные окружения сервисов, запускать деплои и выполнять
  другие операции. Используйте ключ с минимальными правами и отзывайте его, когда он
  больше не нужен.
- Если ключ мог быть раскрыт, отзовите его в Dashboard и создайте новый.
- Вместо переменной окружения OpenCode поддерживает чтение секрета из файла:
  `"Authorization": "Bearer {file:~/.secrets/render-api-key}"`. Файл должен находиться
  вне репозитория.

Официальная документация:
[Render MCP Server](https://render.com/docs/mcp-server) и
[OpenCode MCP servers](https://opencode.ai/docs/mcp-servers).
