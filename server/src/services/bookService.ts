import { ApiError } from '../errors.js'
import { bookStorage } from '../storage/bookStorage.js'
import type { Book, BookInput, ListQuery } from '../types/book.js'

function notFound(id: number): ApiError {
	return new ApiError(404, 'NOT_FOUND', `Book ${id} was not found`)
}

export const bookService = {
	list(query: ListQuery) {
		return bookStorage.list(query)
	},

	async get(id: number): Promise<Book> {
		const book = await bookStorage.get(id)
		if (!book) {
			throw notFound(id)
		}
		return book
	},

	create(input: BookInput) {
		return bookStorage.create(input)
	},

	async update(id: number, input: BookInput): Promise<Book> {
		const book = await bookStorage.update(id, input)
		if (!book) {
			throw notFound(id)
		}
		return book
	},

	async remove(id: number): Promise<void> {
		if (!(await bookStorage.remove(id))) {
			throw notFound(id)
		}
	}
}
