# Список задач (To-Do List)

Веб-приложение «Список задач» на полном стеке:

- **Бэкенд** — C#, ASP.NET Core 10: контроллеры + сервисный слой, DI, Entity Framework Core
- **Фронтенд** — TypeScript + Vite
- **База данных** — PostgreSQL 17 (portable, лежит в `db/`, установка в систему не требуется)

## Функции

1. Добавление задач с **приоритетом** (низкий / средний / высокий) и **дедлайном**
2. Отметка выполненных задач (чекбокс)
3. Удаление задач (по одной и всех выполненных сразу)
4. Сохранение задач после обновления страницы — данные хранятся в PostgreSQL
5. Сортировка: активные сверху, по приоритету и дедлайну; просроченные подсвечиваются

## Интерфейс

![Интерфейс приложения](docs/screenshot.png)

- Поле ввода + выбор приоритета + дата дедлайна, кнопка «Добавить»
- У каждой задачи: чекбокс, цветной бейдж приоритета, дедлайн, кнопка удаления
- Просроченные задачи подсвечиваются красным («Просрочено: …»)
- Выполненные задачи зачёркиваются и уезжают вниз списка
- Внизу — счётчик «Осталось / Выполнено» и кнопка «Удалить выполненные»

## Запуск (разработка)

```bash
npm run dev
```

Одна команда поднимает всё: PostgreSQL (инициализируется при первом запуске),
API на `http://localhost:5000` и фронтенд на `http://localhost:7100`.
Остановка — `Ctrl+C` (все процессы завершаются корректно).

## Архитектура бэкенда

```
HTTP → TodosController → ITodoService (DI, scoped) → TodoDbContext → PostgreSQL
```

- `Controllers/TodosController.cs` — только HTTP: маршруты, коды ответов, валидация входа
- `Services/ITodoService.cs` + `Services/TodoService.cs` — бизнес-логика и запросы к БД
- `Data/TodoDbContext.cs` — EF Core, маппинг на таблицу `todos`
- `Models/` — сущность `TodoItem`, enum `Priority`
- `Dtos/` — модели запросов `CreateTodoRequest` / `UpdateTodoRequest`
- DI-регистрация в `Program.cs`: `AddDbContext`, `AddScoped<ITodoService, TodoService>`,
  `AddControllers` (с `JsonStringEnumConverter` — enum'ы ходят строками)

## Структура

```
├── package.json        # точка входа: npm run dev
├── scripts/dev.mjs     # оркестратор: БД + бэкенд + фронтенд
├── docs/screenshot.png # скриншот интерфейса
├── server/             # ASP.NET Core Web API (C#)
│   ├── Program.cs          # состав приложения и DI
│   ├── Controllers/        # TodosController
│   ├── Services/           # ITodoService / TodoService
│   ├── Data/               # TodoDbContext (Npgsql)
│   ├── Models/             # TodoItem, Priority
│   └── Dtos/               # запросы API
├── client/             # фронтенд (TypeScript + Vite)
│   ├── index.html
│   └── src/            # main.ts, style.css
└── db/                 # portable PostgreSQL 17 + данные (db/data)
```

## API

| Метод | Путь | Описание |
| ----- | ---- | -------- |
| GET | `/api/todos` | Список задач (отсортированный) |
| POST | `/api/todos` | Создать `{ "title", "priority"?, "dueDate"? }` |
| PATCH | `/api/todos/{id}` | Обновить `{ "isCompleted"?, "priority"?, "dueDate"?, "title"? }` |
| DELETE | `/api/todos/{id}` | Удалить задачу |

`priority`: `"Low" | "Medium" | "High"`, `dueDate`: `"YYYY-MM-DD"` или `null`.

## Деплой (production)

### 1. База данных

Portable PostgreSQL из `db/` предназначен только для разработки. На сервере
поставьте обычный PostgreSQL и создайте роль и базу с паролем:

```sql
CREATE ROLE todo LOGIN PASSWORD 'сильный_пароль';
CREATE DATABASE tododb OWNER todo;
```

### 2. Бэкенд

```bash
cd server
dotnet publish -c Release -o publish
```

Строку подключения на проде передавайте через переменную окружения
(она переопределяет `appsettings.json`):

```bash
export ConnectionStrings__DefaultConnection="Host=db-host;Port=5432;Database=tododb;Username=todo;Password=сильный_пароль"
export ASPNETCORE_URLS="http://0.0.0.0:5000"
export ASPNETCORE_ENVIRONMENT="Production"
dotnet publish/TodoApi.dll
```

Для прода вместо `EnsureCreated()` рекомендуется миграции EF Core:

```bash
dotnet tool install --global dotnet-ef
dotnet ef migrations add InitialCreate --project server
dotnet ef database update --project server
```

### 3. Фронтенд

```bash
cd client
npm run build   # статика в client/dist/
```

Папку `dist/` отдавайте любым статическим сервером. Пример для nginx
(`/api` проксируется на бэкенд):

```nginx
server {
    listen 80;
    root /var/www/todo/dist;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
    }

    location / {
        try_files $uri /index.html;
    }
}
```

### 4. Вариант с Docker

```yaml
# docker-compose.yml (пример)
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_DB: tododb
      POSTGRES_USER: todo
      POSTGRES_PASSWORD: сильный_пароль
    volumes:
      - pgdata:/var/lib/postgresql/data

  api:
    build: ./server
    environment:
      ConnectionStrings__DefaultConnection: Host=db;Port=5432;Database=tododb;Username=todo;Password=сильный_пароль
      ASPNETCORE_URLS: http://0.0.0.0:5000
    depends_on: [db]
    ports:
      - "5000:5000"

volumes:
  pgdata:
```

Фронтенд собирается в `dist/` и раздаётся nginx'ом (см. выше) либо отдельным
контейнером с nginx.

## Примечания

- Строка подключения: `server/appsettings.json` → `ConnectionStrings:DefaultConnection`
  (по умолчанию `127.0.0.1:5433`, база `tododb`, пользователь `postgres`, trust-авторизация).
  Порт 5433 выбран, чтобы не конфликтовать с PostgreSQL в Docker на 5432.
- Таблица `todos` создаётся автоматически при первом запуске (`EnsureCreated`).
- Фронтенд проксирует `/api/*` на бэкенд через Vite, поэтому CORS-проблем нет.
- Кэш NuGet настроен на `D:\nuget-packages` (системный диск C: не забивается).
