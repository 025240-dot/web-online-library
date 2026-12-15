-- Server-side sessions. The browser keeps a random token in an httpOnly
-- cookie; only its SHA-256 hash is stored in the database.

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

CREATE INDEX sessions_user_id_idx ON sessions (user_id);
CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);
