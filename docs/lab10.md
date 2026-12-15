# Звіт з лабораторної роботи 10

## Загальна інформація

- **Назва роботи:** Безпека, оптимізація та розгортання застосунку
- **Варіант / предметна область:** Онлайн-бібліотека (продовження лаб. 8-9)

## Посилання

- **Репозиторій:** https://github.com/025240-dot/web-online-library
- **Розгорнутий клієнт (GitHub Pages):** https://025240-dot.github.io/web-online-library/
- **Розгорнутий сервер (Vercel):** https://web-online-library-api.vercel.app
- **База даних:** керований PostgreSQL (Neon), підключення через `DATABASE_URL`

> Сервер розгорнуто на Vercel, базу даних — на Neon PostgreSQL. Клієнт деплоїться на GitHub Pages workflow (потрібен push у `main` зі змінною `VITE_API_URL`).

## Мета роботи

Захистити застосунок від типових загроз, оптимізувати його завантаження та
розгорнути клієнтську й серверну частини у мережі.

## Реалізований функціонал

- Проведено аудит безпеки клієнта, API та конфігурації.
- Усунуто понад три проблеми безпеки (див. таблицю).
- Реалізовано автентифікацію: вхід за email/паролем, паролі зберігаються як bcrypt-хеші.
- Сесії зберігаються в PostgreSQL; браузер отримує лише випадковий `httpOnly` cookie.
- Маршрути зміни даних (`POST/PUT/DELETE /api/v1/books`) захищені на сервері:
  потрібні автентифікація, роль `admin` і CSRF-токен.
- Додано security-заголовки Helmet, обмеження розміру JSON, rate limiting,
  строгий CORS зі списком дозволених origin.
- Оптимізовано зображення, додано `loading="lazy"`/`decoding="async"`, задано
  розміри зображень, зменшено CLS.
- Підготовлено деплой: GitHub Pages для клієнта, Vercel-конфіг для сервера, Neon для PostgreSQL.
- Оновлено README з інструкціями запуску, змінними середовища та адресами.

## Аудит безпеки та усунені вразливості

| #   | Проблема                                                                       | Механізм загрози                                                                                                                                        | Застосований захист                                                                                                                                                                                                                                                       | Як перевірено                                                                                                                                      |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Маршрути створення/редагування/видалення книг були відкриті без автентифікації | Будь-який клієнт міг надіслати `POST/PUT/DELETE /api/v1/books` і змінити каталог                                                                        | Додано автентифікацію через сесії в PostgreSQL + `httpOnly` cookie, перевірку ролі `admin` і CSRF-токен у заголовку `X-CSRF-Token`. Перевірка виконується на сервері в middleware                                                                                         | Запит без cookie повертає `401 UNAUTHORIZED`; запит читача повертає `403 FORBIDDEN`; запит адміна без CSRF — `403`; з валідним cookie+CSRF — `201` |
| 2   | Паролі в seed-даних були плейсхолдерами, механізму входу не існувало           | Неможливо було безпечно розмежувати доступ; у реальній системі паролі не можна зберігати у відкритому вигляді                                           | Додано bcrypt-хешування (`bcryptjs`, 12 rounds), перевірку пароля через `bcrypt.compare`, у БД зберігається лише `password_hash`. Для невідомого email виконується порівняння з dummy-hash, щоб не розкривати наявність акаунта                                           | Перевірено логін з правильним/неправильним паролем; у БД видно лише хеші, не паролі                                                                |
| 3   | CORS дозволяв будь-який origin (`*`), не було security-заголовків і обмежень   | Сторонній сайт міг читати API-відповіді з браузера; відсутні заголовки ускладнювали захист від clickjacking/MIME sniffing; можна було перевантажити API | `CORS_ORIGIN` — обов'язковий список конкретних origin (не `*`), `credentials: true`; Helmet додає security-заголовки (`X-Content-Type-Options`, `X-Frame-Options: DENY`, тощо); rate limit 300/15 хв + окремий ліміт на login 10/15 хв; `express.json({ limit: '32kb' })` | Сервер відхиляє `*` у конфігу; для стороннього Origin відповідь не містить дозволу CORS; заголовки видно у відповіді `/api/v1/health`              |
| 4   | Поле `cover` приймало довільний рядок                                          | Можна було зберегти неконтрольоване значення/посилання у даних                                                                                          | Валідація дозволяє лише `null`, локальний шлях `images/...` або `http(s)` URL                                                                                                                                                                                             | Некоректний `cover` відхиляється з `422 VALIDATION_ERROR`                                                                                          |

Також збережені попередні захисти з лаб. 8-9: параметризовані SQL-запити (`$1`, `ANY($2::text[])`), whitelist для `sort/order`, валідація вхідних даних, обмеження цілісності в PostgreSQL.

## Автентифікація та захист маршрутів

### Схема сесії

1. Користувач надсилає `POST /api/v1/auth/login` з email і паролем.
2. Сервер знаходить користувача за email, перевіряє пароль через bcrypt.
3. Створюється випадковий токен сесії (32 байти, `base64url`), у БД зберігається лише SHA-256 хеш токена.
4. Токен віддається браузеру в `httpOnly` cookie `library_session` (`SameSite=None; Secure` у production, `SameSite=Lax` локально).
5. CSRF-токен детерміновано обчислюється від session token і повертається клієнту у JSON; клієнт тримає його лише в пам'яті (не в localStorage).
6. Для мутацій клієнт надсилає cookie автоматично і додає `X-CSRF-Token`. Сервер перевіряє cookie-сесію, origin і CSRF-токен.

Таблиця сесій (`server/db/migrations/003_sessions.sql`):

```sql
CREATE TABLE sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id integer NOT NULL,
    token_hash char(64) NOT NULL,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT sessions_token_unique UNIQUE (token_hash),
    CONSTRAINT sessions_user_fk FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT sessions_expiry_future CHECK (expires_at > created_at)
);
```

### Захищені маршрути

| Маршрут                    | Доступ                          |
| -------------------------- | ------------------------------- |
| `GET /api/v1/books`        | Публічний                       |
| `GET /api/v1/books/:id`    | Публічний                       |
| `POST /api/v1/books`       | Тільки admin + CSRF             |
| `PUT /api/v1/books/:id`    | Тільки admin + CSRF             |
| `DELETE /api/v1/books/:id` | Тільки admin + CSRF             |
| `POST /api/v1/auth/login`  | Публічний (rate limit)          |
| `GET /api/v1/auth/me`      | Авторизований користувач        |
| `POST /api/v1/auth/logout` | Авторизований користувач + CSRF |

Демонстраційний обліковий запис адміністратора (з seed): `elvira@example.com` / `Admin123!`.

## Оптимізація

### Що було зроблено

- Стиснуто зображення обкладинок (`jpg`, resize до висоти 480px, strip metadata, quality 82).
- Додано `loading="lazy"` і `decoding="async"` для зображень у каталозі/модальному вікні.
- Задано явні `width`/`height` та CSS-правила для збереження пропорцій.
- Додано favicon (`logo.svg`), щоб прибрати 404 на `/favicon.ico`.
- Усунуто layout shift: додано `align-content: start` для grid-контейнера та стабільний skeleton під час завантаження каталогу.
- Зібрано production-бандл Vite (`pnpm run build`).

### Розмір ресурсів

| Ресурс                                  |         До |      Після |
| --------------------------------------- | ---------: | ---------: |
| `public/images/kobzar.jpg`              |    256 KiB |     47 KiB |
| `public/images/pride-and-prejudice.jpg` |    193 KiB |     57 KiB |
| `public/images/the-time-machine.jpg`    |     18 KiB |    20 KiB* |
| JS bundle (dist)                        | 269.56 KiB | 275.02 KiB |
| CSS bundle (dist)                       |   7.11 KiB |   7.94 KiB |
| Загальний `dist`                        |    752 KiB |    416 KiB |

\* маленьке зображення не стало меншим після resize/quality, але лишилось у прийнятному розмірі.

Невелике зростання JS/CSS пояснюється доданим кодом автентифікації (AuthContext, login page, перевірка сесії).

### Вимірювання Lighthouse (mobile, `/books`)

Вимірювання виконано локально на production preview (`vite preview`) у headless Chrome.

| Метрика        | До оптимізації | Після оптимізації |
| -------------- | -------------: | ----------------: |
| Performance    |             61 |                98 |
| Accessibility  |            100 |               100 |
| Best Practices |             92 |                92 |
| SEO            |            100 |               100 |
| FCP            |          0.8 s |             0.8 s |
| LCP            |          4.4 s |             2.4 s |
| TBT            |           0 ms |              0 ms |
| CLS            |          0.861 |             0.004 |
| Speed Index    |          0.8 s |             0.8 s |
| Total transfer |        565 KiB |           224 KiB |

Скріншоти:

![Lighthouse до оптимізації](images/lab10-lighthouse-before.png)

![Lighthouse після оптимізації](images/lab10-lighthouse-after.png)

HTML-звіти Lighthouse збережено у `docs/images/lab10-lighthouse-before.html` та
`docs/images/lab10-lighthouse-after.html`.

Найбільший вплив дали стиснення зображень (зменшення LCP/transfer) і стабілізація
layout (зменшення CLS з 0.861 до 0.004).

## Розгортання

### Обрана схема

- **Клієнт:** GitHub Pages (вже налаштований workflow `.github/workflows/deploy.yml`).
- **Сервер:** Vercel (Node.js serverless function, конфіг `server/vercel.json`).
- **База:** Neon PostgreSQL (керована БД).

### Змінні середовища

#### Клієнт (GitHub Actions / Vite)

| Змінна         | Призначення                                                  |
| -------------- | ------------------------------------------------------------ |
| `VITE_API_URL` | Базовий URL API, напр. `https://<project>.vercel.app/api/v1` |

#### Сервер (Vercel / локально)

| Змінна             | Призначення                                                       |
| ------------------ | ----------------------------------------------------------------- |
| `NODE_ENV`         | `production` на Vercel                                            |
| `PORT`             | Порт локального запуску                                           |
| `CORS_ORIGIN`      | Дозволені origin через кому, напр. `https://025240-dot.github.io` |
| `RATE_LIMIT`       | Загальний ліміт запитів на 15 хв                                  |
| `LOGIN_RATE_LIMIT` | Ліміт спроб входу на 15 хв                                        |
| `SESSION_TTL_DAYS` | Термін дії сесії                                                  |
| `COOKIE_SECURE`    | `true` у production (обов'язково для cross-site cookie)           |
| `DATABASE_URL`     | Рядок підключення PostgreSQL (Neon)                               |
| `DB_POOL_MAX`      | Максимум з'єднань у пулі                                          |
| `DATABASE_SSL`     | `true` для Neon                                                   |

Значення секретів у репозиторій не додаються (`.env` ігнорується).

### Інструкція деплою

1. Створити PostgreSQL у Neon і скопіювати `DATABASE_URL`.
2. Авторизувати Vercel під потрібним акаунтом: `vercel login` (або використати токен потрібного акаунта).
3. Задеплоїти сервер з каталогу `server/`:

   ```bash
   cd server
   vercel --prod
   ```

4. У Vercel Project Settings додати змінні середовища (`DATABASE_URL`, `DATABASE_SSL=true`,
   `CORS_ORIGIN=https://025240-dot.github.io`, `COOKIE_SECURE=true`, `NODE_ENV=production` тощо).
5. Виконати міграції/seed проти Neon:

   ```bash
   cd server
   DATABASE_URL='<neon-url>' DATABASE_SSL=true pnpm db:reset
   ```

6. У GitHub repository variable `VITE_API_URL` вказати `https://<vercel-domain>/api/v1`.
7. Запустити GitHub Pages deploy workflow (push у `main` або вручну).

### Перевірка після розгортання

Після деплою потрібно пройти:

- відкриття каталогу та сторінки книги;
- вхід адміністратора;
- створення книги через форму;
- перевірку, що неавторизований POST повертає 401;
- перевірку на мобільному пристрої (viewport/Chrome DevTools або реальний телефон).

## Труднощі та їх вирішення

- **Cross-site cookie між GitHub Pages і Vercel.** Браузер не прийме `SameSite=None` cookie без `Secure`.
  Тому у production використовується `SameSite=None; Secure; HttpOnly`, а локально — `SameSite=Lax`.
- **CSRF при cookie-автентифікації.** Cookie надсилаються автоматично, тому додано CSRF-токен
  у заголовку `X-CSRF-Token` і перевірку Origin на сервері.
- **401 у консолі для `/auth/me`.** Для гостя це очікувана відповідь; клієнт обробляє 401 як стан
  «не авторизований» і не показує помилку користувачу.
- **CLS на сторінці каталогу.** Після першого вимірювання LCP покращився завдяки стислим зображенням,
  але CLS лишався високим через стрибок макета під час завантаження даних. Виправлено skeleton-станом
  і `align-content: start` для grid-контейнера.
- **Vercel деплой.** Потрібна авторизація саме в потрібному акаунті Vercel; деплой не виконувався
  автоматично, щоб не використати неправильний обліковий запис.

## Висновки

У лабораторній роботі 10 застосунок було підготовлено до експлуатації: додано
автентифікацію з bcrypt-хешами паролів і серверними сесіями, захищено маршрути
зміни даних, налаштовано CORS/Helmet/rate limiting, оптимізовано зображення та
стабільність макета. Після оптимізації Lighthouse Performance на сторінці каталогу
зріс з 61 до 98, LCP зменшився з 4.4 s до 2.4 s, CLS — з 0.861 до 0.004.
