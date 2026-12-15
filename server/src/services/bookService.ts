import { ApiError } from '../errors.js'
import { bookStorage } from '../storage/bookStorage.js'
import type { Book, BookInput, ListQuery } from '../types/book.js'

function notFound(id: number): ApiError {
	return new ApiError(404, 'NOT_FOUND', `Book ${id} was not found`)
}

export const bookService = {
	list({ page, limit, search, genre, sort, order }: ListQuery) {
		const query = search.toLowerCase()
		const direction = order === 'asc' ? 1 : -1

		const found = bookStorage
			.findAll()
			.filter(
				book =>
					(!genre || book.genre === genre) &&
					(book.title.toLowerCase().includes(query) ||
						book.author.toLowerCase().includes(query))
			)
			.sort((a, b) => {
				const left = a[sort]
				const right = b[sort]
				return typeof left === 'number'
					? (left - Number(right)) * direction
					: left.localeCompare(String(right)) * direction
			})

		return {
			data: found.slice((page - 1) * limit, page * limit),
			pagination: {
				page,
				limit,
				total: found.length,
				totalPages: Math.ceil(found.length / limit)
			}
		}
	},

	get(id: number): Book {
		const book = bookStorage.findById(id)
		if (!book) {
			throw notFound(id)
		}
		return book
	},

	create(input: BookInput): Book {
		return bookStorage.create(input)
	},

	update(id: number, input: BookInput): Book {
		const book = bookStorage.update(id, input)
		if (!book) {
			throw notFound(id)
		}
		return book
	},

	remove(id: number): void {
		if (!bookStorage.remove(id)) {
			throw notFound(id)
		}
	}
}
