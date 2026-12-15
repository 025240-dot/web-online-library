# Лабораторна робота 9. База даних і повний цикл роботи з даними

**Репозиторій:** https://github.com/025240-dot/web-online-library

**Опублікована збірка:** https://025240-dot.github.io/web-online-library/

## Мета

Спроєктувати схему даних онлайн-бібліотеки, підключити PostgreSQL до сервера й
забезпечити повний цикл роботи з даними: від форми в інтерфейсі до збереження в
базі та відображення після перезавантаження сторінки.

## Що зроблено

1. Спроєктовано реляційну схему з п'яти сутностей (автори, книги, жанри,
   користувачі, статуси читання) і проміжної таблиці `book_genres`.
2. Створено дві міграції: структура таблиць та індекси.
3. Написано сценарій початкових даних: 40 книг, 16 авторів, 4 жанри, 5
   користувачів і 12 статусів читання.
4. Додано `docker-compose.yml` з PostgreSQL 17, пул з'єднань `pg` і змінну
   `DATABASE_URL`.
5. Замінено сховище в пам'яті на SQL-запити. Усі операції з даними виконуються
   через параметризовані запити.
6. Додано індекси для пошуку, фільтрації, сортування та зовнішніх ключів.
7. Порівняно плани виконання запитів до й після додавання індексів на 100 000
   рядків.
8. Перевірено наскрізний ланцюжок у браузері: книга, створена через форму,
   з'являється в каталозі після перезавантаження.

## 1. Схема даних

### Сутності та атрибути

| Сутність           | Атрибути                                                                                                   | Ключі та обмеження                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `authors`          | `id`, `name`, `country`, `biography`, `created_at`                                                         | PK `id`, UNIQUE `name`, `name` не порожнє                                                |
| `books`            | `id`, `title`, `author_id`, `year`, `description`, `cover`, `cover_alt`, `url`, `created_at`, `updated_at` | PK `id`, FK `author_id`, UNIQUE `(title, author_id)`, `year` у межах 1000–2100           |
| `genres`           | `id`, `slug`, `name`                                                                                       | PK `id`, UNIQUE `slug`, UNIQUE `name`, `slug` лише з малих латинських літер і дефіса     |
| `book_genres`      | `book_id`, `genre_id`                                                                                      | PK `(book_id, genre_id)`, FK з `ON DELETE CASCADE` / `RESTRICT`                          |
| `users`            | `id`, `name`, `email`, `password_hash`, `role`, `created_at`                                               | PK `id`, UNIQUE `email`, `role` — `reader` або `admin`                                   |
| `reading_statuses` | `user_id`, `book_id`, `status`, `progress`, `updated_at`                                                   | PK `(user_id, book_id)`, `status` — `planned` / `reading` / `finished`, `progress` 0–100 |

Таблиці `users` і `reading_statuses` описують майбутній список читання. Вхід і
хешування паролів у цій роботі ще не реалізовані: `password_hash` у тестових
даних є заглушкою, а справжня автентифікація буде в лабораторній роботі 10.

### Зв'язки

```mermaid
erDiagram
    AUTHORS ||--o{ BOOKS : "пише"
    BOOKS ||--o{ BOOK_GENRES : "має"
    GENRES ||--o{ BOOK_GENRES : "належить до"
    USERS ||--o{ READING_STATUSES : "веде"
    BOOKS ||--o{ READING_STATUSES : "отримує"

    AUTHORS {
        int id PK
        varchar name UK
        varchar country
        text biography
    }
    BOOKS {
        int id PK
        varchar title
        int author_id FK
        smallint year
        text description
        varchar cover
        varchar url
    }
    GENRES {
        smallint id PK
        varchar slug UK
        varchar name UK
    }
    BOOK_GENRES {
        int book_id PK
        smallint genre_id PK
    }
    USERS {
        int id PK
        varchar email UK
        varchar password_hash
        varchar role
    }
    READING_STATUSES {
        int user_id PK
        int book_id PK
        varchar status
        smallint progress
    }
```

**Чому саме такі зв'язки.**

- `authors` → `books` — один-до-багатьох. В одного автора багато книг, але в
  цій моделі в книги один основний автор. Якби знадобилися співавтори, зв'язок
  довелося б замінити на багато-до-багатьох через окрему таблицю.
- `books` ↔ `genres` — багато-до-багатьох. Книга може належати до кількох
  жанрів (наприклад, «1984» — це і наукова фантастика, і роман), а жанр
  об'єднує багато книг. Тому потрібна проміжна таблиця `book_genres`, а не
  текстове поле `genre` у `books`.
- `users` ↔ `books` — багато-до-багатьох через `reading_statuses`. Один
  користувач має багато книг у списку читання, одна книга є в багатьох
  користувачів. Складений первинний ключ `(user_id, book_id)` не дає створити
  два статуси для однієї пари.
- `ON DELETE RESTRICT` для автора й жанру не дає випадково видалити довідник,
  на який ще посилаються книги. `ON DELETE CASCADE` для `book_genres` і
  `reading_statuses` прибирає залежні рядки разом із книгою або користувачем.

### П'ять типових запитів

1. Каталог із фільтром за жанром, сортуванням і пагінацією:

```sql
SELECT b.id, b.title, a.name AS author, b.year
FROM books b
JOIN authors a ON a.id = b.author_id
WHERE EXISTS (
	SELECT 1 FROM book_genres bg
	JOIN genres g ON g.id = bg.genre_id
	WHERE bg.book_id = b.id AND g.slug = $1
)
ORDER BY b.year DESC
LIMIT $2 OFFSET $3;
```

2. Пошук за назвою або автором без урахування регістру:

```sql
SELECT b.id, b.title, a.name AS author
FROM books b
JOIN authors a ON a.id = b.author_id
WHERE b.title ILIKE $1 OR a.name ILIKE $1;
```

3. Картка книги з усіма жанрами:

```sql
SELECT b.*, array_agg(g.slug ORDER BY g.name) AS genres
FROM books b
JOIN book_genres bg ON bg.book_id = b.id
JOIN genres g ON g.id = bg.genre_id
WHERE b.id = $1
GROUP BY b.id;
```

4. Кількість книг за жанрами:

```sql
SELECT g.name, count(*) AS books
FROM book_genres bg
JOIN genres g ON g.id = bg.genre_id
GROUP BY g.name
ORDER BY books DESC;
```

5. Список читання користувача:

```sql
SELECT b.title, rs.status, rs.progress
FROM reading_statuses rs
JOIN books b ON b.id = rs.book_id
WHERE rs.user_id = $1
ORDER BY rs.updated_at DESC;
```

## 2. Міграції

Міграції лежать у `server/db/migrations`. Вони виконуються послідовно, а
застосовані файли записуються в таблицю `schema_migrations`. Завдяки цьому
структуру можна відтворити однією командою на будь-якому комп'ютері.

`001_init.sql`:

```sql
CREATE TABLE authors (
	id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	name varchar(100) NOT NULL,
	country varchar(100),
	biography text,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT authors_name_unique UNIQUE (name),
	CONSTRAINT authors_name_not_blank CHECK (btrim(name) <> '')
);

CREATE TABLE genres (
	id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	slug varchar(50) NOT NULL,
	name varchar(100) NOT NULL,
	CONSTRAINT genres_slug_unique UNIQUE (slug),
	CONSTRAINT genres_name_unique UNIQUE (name),
	CONSTRAINT genres_slug_format CHECK (slug ~ '^[a-z0-9-]+$')
);

CREATE TABLE books (
	id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	title varchar(150) NOT NULL,
	author_id integer NOT NULL,
	year smallint NOT NULL,
	description text NOT NULL,
	cover varchar(255),
	cover_alt varchar(255) NOT NULL DEFAULT '',
	url varchar(500) NOT NULL DEFAULT '',
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT books_title_not_blank CHECK (btrim(title) <> ''),
	CONSTRAINT books_title_author_unique UNIQUE (title, author_id),
	CONSTRAINT books_year_range CHECK (year BETWEEN 1000 AND 2100),
	CONSTRAINT books_description_length CHECK (char_length(description) <= 2000),
	CONSTRAINT books_url_format CHECK (url = '' OR url ~ '^https?://'),
	CONSTRAINT books_author_fk FOREIGN KEY (author_id)
		REFERENCES authors (id) ON DELETE RESTRICT
);

CREATE TABLE book_genres (
	book_id integer NOT NULL,
	genre_id smallint NOT NULL,
	PRIMARY KEY (book_id, genre_id),
	CONSTRAINT book_genres_book_fk FOREIGN KEY (book_id)
		REFERENCES books (id) ON DELETE CASCADE,
	CONSTRAINT book_genres_genre_fk FOREIGN KEY (genre_id)
		REFERENCES genres (id) ON DELETE RESTRICT
);

CREATE TABLE users (
	id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	name varchar(100) NOT NULL,
	email varchar(255) NOT NULL,
	password_hash varchar(255) NOT NULL,
	role varchar(20) NOT NULL DEFAULT 'reader',
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT users_name_not_blank CHECK (btrim(name) <> ''),
	CONSTRAINT users_email_unique UNIQUE (email),
	CONSTRAINT users_email_format CHECK (
		email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
	),
	CONSTRAINT users_role_allowed CHECK (role IN ('reader', 'admin'))
);

CREATE TABLE reading_statuses (
	user_id integer NOT NULL,
	book_id integer NOT NULL,
	status varchar(20) NOT NULL,
	progress smallint NOT NULL DEFAULT 0,
	updated_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (user_id, book_id),
	CONSTRAINT reading_statuses_user_fk FOREIGN KEY (user_id)
		REFERENCES users (id) ON DELETE CASCADE,
	CONSTRAINT reading_statuses_book_fk FOREIGN KEY (book_id)
		REFERENCES books (id) ON DELETE CASCADE,
	CONSTRAINT reading_statuses_status_allowed CHECK (
		status IN ('planned', 'reading', 'finished')
	),
	CONSTRAINT reading_statuses_progress_range CHECK (progress BETWEEN 0 AND 100),
	CONSTRAINT reading_statuses_finished_progress CHECK (
		status <> 'finished' OR progress = 100
	)
);
```

`002_indexes.sql`:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX books_author_id_idx ON books (author_id);
CREATE INDEX books_year_idx ON books (year);
CREATE INDEX books_title_idx ON books (title);
CREATE INDEX authors_name_idx ON authors (name);

CREATE INDEX books_title_trgm_idx ON books USING gin (title gin_trgm_ops);
CREATE INDEX authors_name_trgm_idx ON authors USING gin (name gin_trgm_ops);

CREATE INDEX book_genres_genre_id_idx ON book_genres (genre_id);
CREATE INDEX reading_statuses_book_id_idx ON reading_statuses (book_id);
```

## 3. Початкові дані

Сценарій `server/db/seed.sql` очищає таблиці й завантажує набір, достатній для
перевірки пагінації та фільтрації:

```text
authors         16
books           40
genres           4
book_genres     44
users            5
reading_statuses 12
```

Розподіл книг за жанрами:

```text
Novel            29
Science fiction  10
Non-fiction       3
Poetry            2
```

Сорок книг дають чотири сторінки по 10 записів. Частина книг має два жанри
(наприклад, «1984», «Solaris», «Frankenstein»), тому фільтр за жанром
перевіряє саме проміжну таблицю, а не текстове поле.

## 4. Підключення до сервера

Локальна база запускається через Docker, тому PostgreSQL не потрібно
встановлювати на комп'ютер:

```yaml
services:
  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_DB: library
      POSTGRES_USER: library
      POSTGRES_PASSWORD: library
    ports:
      - '5432:5432'
    volumes:
      - library-data:/var/lib/postgresql/data
```

Рядок підключення винесено у `server/.env`:

```dotenv
DATABASE_URL=postgresql://library:library@localhost:5432/library
DB_POOL_MAX=10
DATABASE_SSL=false
```

Пул з'єднань створюється один раз на весь процес:

```ts
export const pool = new Pool({
	connectionString,
	ssl,
	max: positiveInteger('DB_POOL_MAX', 10),
	idleTimeoutMillis: 30_000,
	connectionTimeoutMillis: 5_000
})
```

Для керованої бази (Neon, Supabase, Render) достатньо змінити `DATABASE_URL` і
поставити `DATABASE_SSL=true`. Пароль не потрапляє в репозиторій: `.env`
ігнорується Git, а у `.env.example` лежить зразок.

Команди запуску:

```bash
docker compose up -d
cd server
cp .env.example .env
pnpm install
pnpm db:reset
pnpm dev
```

`pnpm db:reset` виконує міграції та завантажує початкові дані. Сервер під час
старту перевіряє з'єднання з базою й завершується з поясненням, якщо база
недоступна.

## 5. Операції CRUD

Базова адреса — `/api/v1`. Дані тепер зберігаються в PostgreSQL, тому після
перезапуску сервера книги не зникають.

| Метод  | Шлях         | Параметри                                           | Статуси                 |
| ------ | ------------ | --------------------------------------------------- | ----------------------- |
| GET    | `/books`     | `page`, `limit`, `search`, `genre`, `sort`, `order` | 200, 422                |
| GET    | `/books/:id` | `id`                                                | 200, 400, 404           |
| POST   | `/books`     | тіло з книгою, поле `genres` — масив жанрів         | 201, 400, 409, 422      |
| PUT    | `/books/:id` | `id`, тіло з книгою                                 | 200, 400, 404, 409, 422 |
| DELETE | `/books/:id` | `id`                                                | 204, 400, 404           |

Приклад створення книги з двома жанрами:

```http
POST /api/v1/books
Content-Type: application/json

{
  "title": "Test Book",
  "author": "Test Author",
  "year": 2020,
  "genres": ["novel", "science-fiction"],
  "description": "Created through the API."
}
```

```http
HTTP/1.1 201 Created
Location: /api/v1/books/41

{"id":41,"title":"Test Book","author":"Test Author","year":2020,
 "genres":["novel","science-fiction"],"description":"Created through the API.",
 "cover":null,"coverAlt":"","url":""}
```

### Параметризовані запити

Значення ніколи не склеюються з текстом SQL. У запиті залишаються лише
плейсхолдери `$1`, `$2`, а значення передаються окремим масивом:

```ts
if (search) {
	values.push(`%${search}%`)
	const placeholder = `$${values.length}`
	conditions.push(
		`(b.title ILIKE ${placeholder} OR a.name ILIKE ${placeholder})`
	)
}
if (genre) {
	values.push(genre)
	conditions.push(`EXISTS (
		SELECT 1 FROM book_genres bg
		JOIN genres g ON g.id = bg.genre_id
		WHERE bg.book_id = b.id AND g.slug = $${values.length}
	)`)
}
```

Назви стовпців для сортування не можна передати параметром, тому вони не
беруться з запиту, а вибираються зі сталого словника:

```ts
const SORT_COLUMNS = {
	id: 'b.id',
	title: 'b.title',
	author: 'a.name',
	year: 'b.year'
} as const
```

Жанри під час створення книги вставляються одним запитом, теж із параметром:

```ts
await client.query(
	`INSERT INTO book_genres (book_id, genre_id)
	 SELECT $1, g.id FROM genres g WHERE g.slug = ANY($2::text[])`,
	[bookId, genres]
)
```

Створення книги, пошук або створення автора та вставка жанрів виконуються в
одній транзакції. Якщо хоча б один крок падає, зміни відкочуються.

### Перевірка захисту від ін'єкції

Запит із типовою спробою ін'єкції як рядком пошуку:

```bash
curl --get 'http://localhost:3000/api/v1/books' \
  --data-urlencode "search=' OR 1=1 --"
```

```json
{
	"data": [],
	"pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

Рядок пошуку став значенням параметра, тому повернувся порожній результат, а не
всі книги. Помилки SQL не виникло.

## 6. Обмеження цілісності

Обмеження задані в схемі й діють незалежно від того, скільки програм
звертається до бази. Перевірка нижче виконана безпосередньо в PostgreSQL:

```sql
INSERT INTO books (title, author_id, year, description)
VALUES ('Bad year', 1, 3000, 'Broken year');
-- ERROR: violates check constraint "books_year_range"

INSERT INTO genres (slug, name) VALUES ('novel', 'Another novel');
-- ERROR: duplicate key value violates unique constraint "genres_slug_unique"

DELETE FROM authors WHERE id = 1;
-- ERROR: violates foreign key constraint "books_author_fk"

INSERT INTO reading_statuses (user_id, book_id, status, progress)
VALUES (1, 1, 'finished', 50);
-- ERROR: violates check constraint "reading_statuses_finished_progress"
```

На рівні застосунку помилки бази перетворюються на зрозумілі відповіді, а не на 500. Наприклад, повторне створення тієї самої книги того самого автора:

```http
POST /api/v1/books
{"title":"Kobzar","author":"Taras Shevchenko","year":1840,"genres":["poetry"],"description":"Duplicate."}
```

```http
HTTP/1.1 409 Conflict

{"error":{"code":"CONFLICT","message":"A record with the same value already exists","fields":[]}}
```

Коди `23505`, `23503`, `23502`, `23514` і `22P02` зіставляються зі статусами
409, 422 або 400 у `server/src/middleware/errorHandler.ts`. Деталі SQL-помилки
не надсилаються клієнту, щоб не розкривати структуру бази.

## 7. Індекси та плани виконання

| Індекс                         | Стовпець / тип             | Для чого                                      |
| ------------------------------ | -------------------------- | --------------------------------------------- |
| `books_year_idx`               | `books.year`, btree        | фільтр і сортування за роком                  |
| `books_title_idx`              | `books.title`, btree       | сортування за назвою                          |
| `authors_name_idx`             | `authors.name`, btree      | сортування за автором                         |
| `books_author_id_idx`          | `books.author_id`, btree   | з'єднання книги з автором                     |
| `books_title_trgm_idx`         | `books.title`, GIN trgm    | пошук `ILIKE '%...%'`                         |
| `authors_name_trgm_idx`        | `authors.name`, GIN trgm   | пошук автора за частиною імені                |
| `book_genres_genre_id_idx`     | `book_genres.genre_id`     | фільтр за жанром (PK починається з `book_id`) |
| `reading_statuses_book_id_idx` | `reading_statuses.book_id` | пошук статусів за книгою                      |

Для вимірювання використано `server/db/plans.sql`. Скрипт у транзакції додає
100 000 книг, виконує `ANALYZE`, порівнює план до й після створення індексу та
робить `ROLLBACK`, тому тестові рядки не залишаються в базі.

Запит для перевірки індексу за роком:

```sql
SELECT id, title, year
FROM books
WHERE year BETWEEN 1950 AND 1960
ORDER BY year
LIMIT 20;
```

До індексу — послідовне сканування та сортування:

```text
Limit  (actual time=7.527..7.529 rows=20)
  Buffers: shared hit=1421
  ->  Sort  (Sort Method: top-N heapsort)
        ->  Seq Scan on books
              Filter: ((year >= 1950) AND (year <= 1960))
              Rows Removed by Filter: 91299
Execution Time: 7.542 ms
```

Після індексу — сканування за індексом:

```text
Limit  (actual time=0.038..0.052 rows=20)
  Buffers: shared hit=23 read=2
  ->  Index Scan using books_year_idx on books
        Index Cond: ((year >= 1950) AND (year <= 1960))
Execution Time: 0.063 ms
```

| Показник                     |      До індексу | Після індексу |
| ---------------------------- | --------------: | ------------: |
| Час виконання                |        7.542 ms |      0.063 ms |
| Прочитані сторінки (buffers) |            1421 |            25 |
| Вузол плану                  | Seq Scan + Sort |    Index Scan |

Прискорення — приблизно у 120 разів. Різниця в buffers показує, що база
перестала читати всю таблицю.

Для пошуку за частиною назви (`ILIKE '%Benchmark book 7777%'`) до створення
GIN-індексу також використовувався `Seq Scan` (59.537 ms, 1421 buffer), після —
`Bitmap Index Scan` (10.049 ms, 405 buffers). На 40 реальних книгах планувальник
усе одно обирає послідовне сканування, бо таблиця мала; ефект індексу видно саме
на реалістичному обсязі даних.

## 8. Наскрізна перевірка

Перевірка виконана в справжньому браузері (Chromium) на локально запущеному
клієнті та сервері:

1. Відкрито сторінку `/add`.
2. Заповнено поля title, author, genre, year, description.
3. Натиснуто «Add book» — з'явилося повідомлення «Book added successfully.».
4. Здійснено перехід на `/books` — нова книга є в каталозі.
5. Сторінку перезавантажено — книга залишилася, бо вона в PostgreSQL, а не в
   пам'яті сервера.

```text
form: saved
catalog: visible after navigation
catalog: visible after reload
```

Після перевірки тестовий запис видалено через `DELETE /api/v1/books/:id`, і
кількість книг у базі знову дорівнює 40.

## 9. Виявлені помилки моделювання

- У першій версії жанр був текстовим полем у `books`. Це заважало мати кілька
  жанрів і не давало перевірити, що жанр існує. Виправлено таблицями `genres`
  і `book_genres`.
- Проміжна таблиця без складеного первинного ключа дозволяла б додати той самий
  жанр книзі двічі. Додано `PRIMARY KEY (book_id, genre_id)`.
- Без `ON DELETE` правила видалення книги залишало б «сирітські» рядки в
  `book_genres` і `reading_statuses`. Додано `CASCADE` для залежних таблиць і
  `RESTRICT` для довідників.
- Зовнішні ключі без індексів сповільнюють з'єднання й каскадне видалення.
  Додано `books_author_id_idx`, `book_genres_genre_id_idx` і
  `reading_statuses_book_id_idx`.
- Звичайний btree-індекс не допомагає запиту `ILIKE '%...%'`. Для пошуку за
  частиною рядка додано `pg_trgm` і GIN-індекси.
- Схема спочатку дозволяла додати ту саму книгу того самого автора двічі.
  Додано `UNIQUE (title, author_id)`; повторна спроба тепер повертає 409, а не
  створює дубль.

## 10. Розгортання бази

Для хостингу обрано PostgreSQL, бо він підтримується безкоштовними керованими
сервісами (Neon, Supabase, Render). Локально база запускається в Docker, а для
мережі достатньо:

1. Створити проєкт PostgreSQL у Neon або Supabase.
2. Скопіювати рядок підключення в `DATABASE_URL` на сервері.
3. Поставити `DATABASE_SSL=true`.
4. Виконати `pnpm db:migrate` і `pnpm db:seed`.

Схема, міграції та запити не залежать від того, де запущена база: локальний
Docker і керований PostgreSQL використовують той самий SQL.

## Висновки

У цій роботі я перевела онлайн-бібліотеку зі сховища в пам'яті на PostgreSQL.
Найважливішим етапом було проєктування схеми: саме зв'язок багато-до-багатьох
між книгами й жанрами та складений ключ у статусах читання визначили, як
виглядатимуть запити. Параметризовані запити й обмеження на рівні схеми
захищають дані від ін'єкцій і помилок застосунку. Порівняння планів показало,
що індекс за роком зменшив час запиту з 7.5 мс до 0.06 мс і кількість
прочитаних сторінок із 1421 до 25. Наскрізна перевірка в браузері підтвердила,
що створена через форму книга зберігається в базі та відображається після
перезавантаження.
