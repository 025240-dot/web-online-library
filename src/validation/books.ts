import { GENRE_LABELS, type Book, type Genre } from '../types/book'

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null
}

function isGenre(value: unknown): value is Genre {
	return typeof value === 'string' && Object.hasOwn(GENRE_LABELS, value)
}

function isBook(value: unknown): value is Book {
	return (
		isRecord(value) &&
		Number.isInteger(value.id) &&
		typeof value.title === 'string' &&
		typeof value.author === 'string' &&
		Number.isInteger(value.year) &&
		Array.isArray(value.genres) &&
		value.genres.length > 0 &&
		value.genres.every(isGenre) &&
		typeof value.description === 'string' &&
		(typeof value.cover === 'string' || value.cover === null) &&
		typeof value.coverAlt === 'string' &&
		typeof value.url === 'string'
	)
}

export function parseBooks(data: unknown): Book[] {
	if (!Array.isArray(data)) {
		throw new Error('Books data is not an array')
	}

	return data.map((item: unknown, index) => {
		if (!isBook(item)) {
			throw new Error(`Invalid book at index ${index}`)
		}
		return item
	})
}

export function parseBook(data: unknown): Book {
	if (!isBook(data)) {
		throw new Error('Invalid book data')
	}
	return data
}
