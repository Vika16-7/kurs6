# «Говорю красиво» — курсовой проект, вариант 28

**Тема:** сервис для обучения словам с карточками и интервальным повторением.  
**Студент:** Головкина Виктория Дмитриевна, группа АС-66.  
**Технологии:** React, Redux Toolkit Query, Express, Prisma ORM, PostgreSQL, JWT, Redis, WebSocket, Prometheus, Docker, Kubernetes, GitHub Actions.

## 1. Возможности

- регистрация и вход, JWT-аутентификация, хеширование паролей bcrypt;
- роли `USER`, `ADMIN` и защищённая роль `SUPERADMIN`; главный администратор управляет администраторами, обычные администраторы — пользователями;
- общий словарь и личные карточки, поиск, создание, изменение и удаление;
- колоды слов: создание, изменение, удаление, привязка карточек к собственной колоде;
- постраничный вывод словарей, поиск без учёта регистра, фильтры карточек по статусу и колоде;
- профиль пользователя;
- защитные HTTP-заголовки (helmet) и миграции базы данных Prisma;
- интервальное повторение на основе упрощённого алгоритма SM-2 (оценка 0–5, расчёт следующей даты);
- тесты с вариантами ответов и сохранением результатов;
- личная статистика;
- Swagger UI / OpenAPI 3.0;
- unit- и API integration-тесты;
- Docker Compose: клиент, API, PostgreSQL и Redis;
- Kubernetes-манифесты: Deployment, StatefulSet, Service, Ingress, ConfigMap, Secret, PVC;
- CI: линтер, тесты, сборка клиента и публикация контейнерных образов в GHCR при push в main;
- Prometheus-метрики `/metrics`, health-check `/health`, Redis-кэш общего словаря, WebSocket endpoint `/ws`.

## 2. Быстрый запуск через Docker (рекомендуется)

Требуется установленный Docker Desktop с Docker Compose.

В корне проекта выполнить:

```powershell
docker compose up --build -d
docker compose ps
```

Открыть:

- приложение: http://localhost:8080
- API: http://localhost:4000/health
- Swagger: http://localhost:4000/docs
- метрики Prometheus: http://localhost:4000/metrics

Остановка:

```powershell
docker compose down
```

Остановка с удалением локальных данных PostgreSQL/Redis (ОСТОРОЖНО):

```powershell
docker compose down -v
```

## 3. Локальный запуск без Docker

Требуются Node.js 22+, PostgreSQL 16+ и Redis 7+ (Redis необязателен: приложение продолжит работать без кэша).

### 3.1 Сервер

```powershell
cd server
Copy-Item .env.example .env
```

В `server/.env` указать корректный `DATABASE_URL`, `JWT_SECRET` (не менее 32 символов), `CORS_ORIGIN` и при наличии `REDIS_URL`. Затем:

```powershell
npm.cmd install
npm.cmd run prisma:generate
npm.cmd run db:deploy
npm.cmd run db:seed
npm.cmd run dev
```

API запустится на http://localhost:4000.

### 3.2 Клиент

В другом окне PowerShell:

```powershell
cd client
Copy-Item .env.example .env
npm.cmd ci
npm.cmd run dev
```

Клиент откроется на http://localhost:5173.

## 4. Демо-учётные записи

Создаются скриптом `server/prisma/seed.js`:

| Роль | Email | Пароль |
|---|---|---|
| USER | student@example.com | Student123! |
| SUPERADMIN | admin@govoryu.local | Admin123! |

Главный администратор создаётся seed-скриптом; при первом запуске существующая запись `admin@govoryu.local` получает роль `SUPERADMIN`. Обычная регистрация всегда создаёт `USER`. Это только демонстрационные локальные данные. Перед реальным размещением сменить пароли, `JWT_SECRET` и секреты БД. Не хранить production-секреты в Git.


### Защита главного администратора в уже созданной базе

После обновления исходных файлов один раз назначьте существующую учётную запись главным администратором. Команду выполнять из корня проекта в PowerShell:

```powershell
$sql = @'
UPDATE "User" SET role = 'SUPERADMIN', status = 'ACTIVE', "updatedAt" = NOW()
WHERE email = 'admin@govoryu.local';
'@
$sql | docker compose exec -T db psql -U govoryu -d govoryu_krasivo
```

Команда меняет только роль и статус указанной учётной записи; карточки, тесты и история не затрагиваются. После этого пересоберите приложение командой `docker compose up --build -d`, выйдите из старой сессии и войдите снова. Главного администратора нельзя блокировать, удалять или лишать роли через API; он может назначать других пользователей администраторами.

## 5. Основные REST-эндпоинты

Все маршруты ниже, кроме регистрации/входа и служебных `/health`, `/docs`, `/metrics`, требуют заголовок `Authorization: Bearer <JWT>`.

| Метод | Маршрут | Назначение |
|---|---|---|
| POST | `/api/auth/register` | Регистрация |
| POST | `/api/auth/login` | Вход |
| GET | `/api/users/me` | Профиль |
| GET | `/api/dictionary` | Общий словарь (параметры `q`, `limit`, `offset`) |
| GET / POST | `/api/userCards` | Список (параметры `q`, `status`, `deckId`, `limit`, `offset`) / создание карточек (поле `deckId` необязательно) |
| GET / PATCH / DELETE | `/api/userCards/:id` | Получение / изменение / удаление карточки |
| POST | `/api/userCards/from-dictionary/:dictionaryCardId` | Добавление слова из общего словаря |
| GET / POST | `/api/decks` | Список / создание колод |
| GET / PATCH / DELETE | `/api/decks/:id` | Получение / изменение / удаление колоды |
| GET | `/api/reviews/due` | Карточки, ожидающие повторения |
| POST | `/api/reviews` | Оценка ответа и планирование повторения |
| GET | `/api/reviews/history` | История повторений |
| GET | `/api/tests` | Список тестов |
| GET | `/api/tests/:id` | Получение теста |
| POST | `/api/tests/:id/submit` | Отправка ответов |
| GET | `/api/stats` | Статистика пользователя |
| GET | `/api/admin/users` | Список пользователей (ADMIN/SUPERADMIN) |
| PATCH | `/api/admin/users/:id/status` | Блокировка / разблокировка (ADMIN: только USER; SUPERADMIN: USER и ADMIN) |
| PATCH | `/api/admin/users/:id/role` | Назначение / снятие ADMIN (только SUPERADMIN) |

Полная спецификация: `server/src/openapi.js`, интерактивная документация: `/docs`.

## 6. Тестирование и качество

Серверные unit- и integration-тесты:

```powershell
cd server
npm.cmd test
```

Для тестов нужна отдельная PostgreSQL-база, указанная в `DATABASE_URL`. Перед первым запуском примените миграции командой `npm.cmd run db:deploy`. Тестовый набор проверяет API-аутентификацию, изоляцию карточек пользователей, привязку к колодам, фильтры и пагинацию, защитные заголовки и алгоритм интервального повторения.

Клиент:

```powershell
cd client
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

## 7. CI и публикация образов

Workflow: `.github/workflows/ci.yml`. Для бонуса CI необходимо:

1. Создать публичный GitHub-репозиторий.
2. Запушить содержимое проекта в ветку `main`.
3. Убедиться, что GitHub Actions workflow `CI` завершился успешно.
4. Проверить публикацию образов в GitHub Container Registry (GHCR).
5. Сохранить скриншот успешного workflow для приложения В пояснительной записки.

Секреты БД и JWT в репозиторий не добавлять. Для данного workflow используется автоматически выдаваемый `GITHUB_TOKEN`.

## 8. Kubernetes

Манифесты находятся в `k8s/all.yaml`. Перед применением заменить:

- `CHANGE_ME_BEFORE_DEPLOY` на пароль PostgreSQL;
- `CHANGE_ME_TO_A_RANDOM_SECRET_OF_32_CHARS_OR_MORE` на случайный JWT-секрет;
- `vika16-7` в адресах GHCR на имя владельца репозитория строчными буквами, если образы публикуются из другого репозитория (то же имя указано в `.github/workflows/ci.yml`);
- `govoryu.example.edu` на домен и настроить Ingress Controller.

Применение:

```bash
kubectl apply -f k8s/all.yaml
kubectl -n govoryu-krasivo get pods,svc,ingress
```

Для учебного кластера необходимо заранее установить Ingress Controller и настроить DNS/hosts. Не использовать демонстрационные секреты в публичном окружении.

## 9. Архитектура

- `client/` — SPA на React, маршрутизация React Router, состояние и запросы Redux Toolkit Query.
- `server/` — REST API Express, middleware авторизации и ролей, бизнес-логика интервального повторения.
- `server/prisma/schema.prisma` — модель данных PostgreSQL: User, DictionaryCard, Deck, UserCard, Review, Test, TestQuestion, TestResult.
- `k8s/` — манифесты Kubernetes.
- `.github/workflows/` — автоматизация CI.

## 10. Миграции базы данных

История миграций хранится в `server/prisma/migrations`. Контейнер сервера при старте выполняет `prisma migrate deploy`, затем заполняет демо-данные. После изменения `schema.prisma` новая миграция создаётся командой `npx prisma migrate dev --name <описание>` в каталоге `server`.

**Если база создана предыдущей версией проекта** (командой `prisma db push`), сервер остановится с ошибкой P3005, потому что в базе нет истории миграций. Структура таблиц не изменилась, поэтому достаточно один раз отметить начальную миграцию применённой. Данные сохранятся:

```powershell
docker compose build
docker compose run --rm server npx prisma migrate resolve --applied 20261224100000_init
docker compose up -d
```

При локальном запуске без Docker выполните в каталоге `server` команду `npx prisma migrate resolve --applied 20261224100000_init`.

## 11. Замечание по развёртыванию

Docker Compose — основной воспроизводимый способ локального запуска. Kubernetes-манифесты подготовлены как шаблон учебного развёртывания: для реального кластера нужно задать собственные секреты, домен и доступные образы GHCR.
