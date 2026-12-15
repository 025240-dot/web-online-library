-- Indexes for columns used in filtering, sorting, searching and joins.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Joining a book with its author and filtering books by author.
CREATE INDEX books_author_id_idx ON books (author_id);

-- Sorting by year, by title and by author.
CREATE INDEX books_year_idx ON books (year);
CREATE INDEX books_title_idx ON books (title);
CREATE INDEX authors_name_idx ON authors (name);

-- Searching books and authors with case-insensitive substring patterns.
CREATE INDEX books_title_trgm_idx ON books USING gin (title gin_trgm_ops);
CREATE INDEX authors_name_trgm_idx ON authors USING gin (name gin_trgm_ops);

-- Filtering books by genre. The primary key of book_genres starts with book_id,
-- so a separate index is needed for the reverse direction.
CREATE INDEX book_genres_genre_id_idx ON book_genres (genre_id);

-- Reading status lookups by book (user lookups are covered by the primary key).
CREATE INDEX reading_statuses_book_id_idx ON reading_statuses (book_id);
