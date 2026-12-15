import type { PoolClient } from 'pg'
import { pool } from '../db/pool.js'
import { ApiError } from '../errors.js'
import type { Book, BookInput, Genre, ListQuery } from '../types/book.js'

interface BookRow {
	id: number
	title: string
	author: string
	year: number
	description: string
	cover: string | null
	cover_alt: string
	url: string
	genres: string[]
}

const SORT_COLUMNS = {
	id: 'b.id',
	title: 'b.title',
	author: 'a.name',
	year: 'b.year'
} as const

// Genres are aggregated in a subquery, so pagination does not multiply rows.
const BOOK_FIELDS = `
	b.id,
	b.title,
	a.name AS author,
	b.year,
	b.description,
	b.cover,
	b.cover_alt,
	b.url,
	COALESCE((
		SELECT array_agg(g.slug ORDER BY g.name)
		FROM book_genres bg
		JOIN genres g ON g.id = bg.genre_id
		WHERE bg.book_id = b.id
	), '{}') AS genres
`

const BOOK_FROM = 'FROM books b JOIN authors a ON a.id = b.author_id'

function toBook(row: BookRow): Book {
	return {
		id: row.id,
		title: row.title,
		author: row.author,
		year: row.year,
		genres: row.genres as Genre[],
		description: row.description,
		cover: row.cover,
		coverAlt: row.cover_alt,
		url: row.url
	}
}

function buildWhere({ search, genre }: ListQuery, values: unknown[]): string {
	const conditions: string[] = []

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
			SELECT 1
			FROM book_genres bg
			JOIN genres g ON g.id = bg.genre_id
			WHERE bg.book_id = b.id AND g.slug = $${values.length}
		)`)
	}

	return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
}

async function findBook(id: number): Promise<Book | undefined> {
	const { rows } = await pool.query<BookRow>(
		`SELECT ${BOOK_FIELDS} ${BOOK_FROM} WHERE b.id = $1`,
		[id]
	)
	const row = rows[0]
	return row ? toBook(row) : undefined
}

// Authors are entered as a name in the form, so the row is created on demand.
async function ensureAuthor(client: PoolClient, name: string): Promise<number> {
	const { rows } = await client.query<{ id: number }>(
		`INSERT INTO authors (name) VALUES ($1)
		 ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
		 RETURNING id`,
		[name]
	)
	return rows[0]!.id
}

async function replaceGenres(
	client: PoolClient,
	bookId: number,
	genres: Genre[]
): Promise<void> {
	await client.query('DELETE FROM book_genres WHERE book_id = $1', [bookId])
	const { rowCount } = await client.query(
		`INSERT INTO book_genres (book_id, genre_id)
		 SELECT $1, g.id FROM genres g WHERE g.slug = ANY($2::text[])`,
		[bookId, genres]
	)
	if ((rowCount ?? 0) !== genres.length) {
		throw new ApiError(422, 'VALIDATION_ERROR', 'Validation failed', [
			{ field: 'genres', message: 'Unknown genre' }
		])
	}
}

export const bookStorage = {
	async list({ page, limit, search, genre, sort, order }: ListQuery): Promise<{
		data: Book[]
		pagination: {
			page: number
			limit: number
			total: number
			totalPages: number
		}
	}> {
		const values: unknown[] = []
		const where = buildWhere(
			{ page, limit, search, genre, sort, order },
			values
		)
		const direction = order === 'asc' ? 'ASC' : 'DESC'

		const offset = (page - 1) * limit
		values.push(limit, offset)
		const limitPlaceholder = `$${values.length - 1}`
		const offsetPlaceholder = `$${values.length}`

		const [found, counted] = await Promise.all([
			pool.query<BookRow>(
				`SELECT ${BOOK_FIELDS} ${BOOK_FROM} ${where}
				 ORDER BY ${SORT_COLUMNS[sort]} ${direction}, b.id ASC
				 LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`,
				values
			),
			pool.query<{ total: number }>(
				`SELECT count(*)::int AS total ${BOOK_FROM} ${where}`,
				values.slice(0, -2)
			)
		])

		const total = counted.rows[0]?.total ?? 0

		return {
			data: found.rows.map(toBook),
			pagination: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit)
			}
		}
	},

	get(id: number): Promise<Book | undefined> {
		return findBook(id)
	},

	async create(input: BookInput): Promise<Book> {
		const client = await pool.connect()
		try {
			await client.query('BEGIN')
			const authorId = await ensureAuthor(client, input.author)
			const { rows } = await client.query<{ id: number }>(
				`INSERT INTO books
					(title, author_id, year, description, cover, cover_alt, url)
				 VALUES ($1, $2, $3, $4, $5, $6, $7)
				 RETURNING id`,
				[
					input.title,
					authorId,
					input.year,
					input.description,
					input.cover,
					input.coverAlt,
					input.url
				]
			)
			const id = rows[0]!.id
			await replaceGenres(client, id, input.genres)
			await client.query('COMMIT')
			return (await findBook(id))!
		} catch (error) {
			await client.query('ROLLBACK')
			throw error
		} finally {
			client.release()
		}
	},

	async update(id: number, input: BookInput): Promise<Book | undefined> {
		const client = await pool.connect()
		try {
			await client.query('BEGIN')
			const exists = await client.query('SELECT 1 FROM books WHERE id = $1', [
				id
			])
			if (!exists.rowCount) {
				await client.query('ROLLBACK')
				return undefined
			}

			const authorId = await ensureAuthor(client, input.author)
			await client.query(
				`UPDATE books
				 SET title = $1, author_id = $2, year = $3, description = $4,
				     cover = $5, cover_alt = $6, url = $7, updated_at = now()
				 WHERE id = $8`,
				[
					input.title,
					authorId,
					input.year,
					input.description,
					input.cover,
					input.coverAlt,
					input.url,
					id
				]
			)
			await replaceGenres(client, id, input.genres)
			await client.query('COMMIT')
			return await findBook(id)
		} catch (error) {
			await client.query('ROLLBACK')
			throw error
		} finally {
			client.release()
		}
	},

	async remove(id: number): Promise<boolean> {
		const { rowCount } = await pool.query('DELETE FROM books WHERE id = $1', [
			id
		])
		return (rowCount ?? 0) > 0
	}
}
