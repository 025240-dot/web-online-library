-- Core schema of the online library.
-- Authors and books are linked one-to-many, books and genres many-to-many.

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

-- A book may belong to several genres, and a genre has many books.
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

-- Reading status is the many-to-many link between users and books.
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
