# Online library

Лабораторні роботи з предмету "Вебпрограмування"

Андріїв Ельвіра Олегівна

- **Клієнт (GitHub Pages):** https://025240-dot.github.io/web-online-library/
- **API (Vercel):** https://web-online-library-api.vercel.app/api/v1
- **База даних:** PostgreSQL (локально Docker / production — Neon)

Предметна область цього проєкту — онлайн-бібліотека, що являє собою систему для
керування книгами, їхніми авторами та жанрами, а також особистими списками
читання користувачів.

Застосунок допомагає читачам знаходити книги, переглядати інформацію про них та
керувати каталогом. Зміна каталогу (створення/редагування/видалення книг)
доступна лише авторизованому адміністратору.

## Технології

- Клієнт: React, TypeScript, Vite, React Router.
- Сервер: Node.js, Express 5, TypeScript.
- База даних: PostgreSQL 17, `pg`, SQL-міграції.
- Безпека: bcrypt-хеші паролів, серверні сесії в PostgreSQL, `httpOnly` cookie,
  CSRF-токен, Helmet, CORS, rate limiting, параметризовані SQL-запити.

## Запуск локально

Потрібні Docker і Node.js.

```bash
# 1. База даних
docker compose up -d

# 2. Сервер
cd server
cp .env.example .env
pnpm install
pnpm db:reset
pnpm dev

# 3. Клієнт (в окремому терміналі, з кореня проєкту)
pnpm install
pnpm dev
```

- Клієнт: http://localhost:5173/web-online-library/
- API: http://localhost:3000/api/v1

Демо-адміністратор після `pnpm db:reset`: `elvira@example.com` / `Admin123!`.

## Змінні середовища

### Клієнт

| Змінна         | Опис                                                              |
| -------------- | ----------------------------------------------------------------- |
| `VITE_API_URL` | Базовий URL API (за замовчуванням `http://localhost:3000/api/v1`) |

### Сервер (`server/.env`)

| Змінна             | Опис                                    |
| ------------------ | --------------------------------------- |
| `PORT`             | Порт API                                |
| `NODE_ENV`         | `development` або `production`          |
| `CORS_ORIGIN`      | Дозволені origin через кому (без `*`)   |
| `RATE_LIMIT`       | Ліміт запитів на 15 хв                  |
| `LOGIN_RATE_LIMIT` | Ліміт спроб входу на 15 хв              |
| `SESSION_TTL_DAYS` | Термін дії сесії                        |
| `COOKIE_SECURE`    | `true` для HTTPS/cross-site cookie      |
| `DATABASE_URL`     | Рядок підключення PostgreSQL            |
| `DB_POOL_MAX`      | Розмір пулу з'єднань                    |
| `DATABASE_SSL`     | `true` для керованих БД (Neon/Supabase) |

Секрети не зберігаються в репозиторії; `.env` ігнорується Git.

## Розгортання

- Клієнт деплоїться на GitHub Pages через `.github/workflows/deploy.yml`.
  Для продакшн-збірки потрібно задати repository variable `VITE_API_URL`.
- Сервер підготовлено до деплою на Vercel з каталогу `server/` (`server/vercel.json`).
- База даних для production — керований PostgreSQL (Neon).

Детальна інструкція та звіт з аудиту/оптимізації: [docs/lab10.md](docs/lab10.md).

## Корисні команди

```bash
pnpm run check        # typecheck + lint + prettier
pnpm run build        # production build клієнта
cd server && pnpm build   # компіляція сервера
cd server && pnpm db:reset # міграції + seed
```
