-- Compares query plans before and after adding an index on a realistic amount
-- of rows. Everything happens in a transaction and is rolled back, so the
-- development data and the indexes stay untouched.

BEGIN;

INSERT INTO books (id, title, author_id, year, description)
OVERRIDING SYSTEM VALUE
SELECT
	1000000 + i,
	'Benchmark book ' || i,
	(SELECT id FROM authors ORDER BY id LIMIT 1),
	1900 + (i % 126),
	'Benchmark description'
FROM generate_series(1, 100000) AS i;

ANALYZE books;

DROP INDEX books_year_idx;

SELECT 'BEFORE: books filtered by year and sorted' AS step;
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, year
FROM books
WHERE year BETWEEN 1950 AND 1960
ORDER BY year
LIMIT 20;

CREATE INDEX books_year_idx ON books (year);
ANALYZE books;

SELECT 'AFTER: books filtered by year and sorted' AS step;
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, year
FROM books
WHERE year BETWEEN 1950 AND 1960
ORDER BY year
LIMIT 20;

DROP INDEX books_title_trgm_idx;

SELECT 'BEFORE: substring search by title' AS step;
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title
FROM books
WHERE title ILIKE '%Benchmark book 7777%'
LIMIT 20;

CREATE INDEX books_title_trgm_idx ON books USING gin (title gin_trgm_ops);
ANALYZE books;

SELECT 'AFTER: substring search by title' AS step;
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title
FROM books
WHERE title ILIKE '%Benchmark book 7777%'
LIMIT 20;

ROLLBACK;
