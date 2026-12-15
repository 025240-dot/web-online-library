import { readFileSync } from 'node:fs'
import type { Book, BookInput } from '../types/book.js'

// Data lives in memory and is reset when the server restarts
const seedUrl = new URL('../../data/books.json', import.meta.url)
const books = JSON.parse(readFileSync(seedUrl, 'utf-8')) as Book[]
let nextId = Math.max(0, ...books.map(book => book.id)) + 1

export const bookStorage = {
	findAll(): Book[] {
		return [...books]
	},

	findById(id: number): Book | undefined {
		return books.find(book => book.id === id)
	},

	create(input: BookInput): Book {
		const book = { id: nextId++, ...input }
		books.push(book)
		return book
	},

	update(id: number, input: BookInput): Book | undefined {
		const index = books.findIndex(book => book.id === id)
		if (index === -1) {
			return undefined
		}
		const book = { id, ...input }
		books[index] = book
		return book
	},

	remove(id: number): boolean {
		const index = books.findIndex(book => book.id === id)
		if (index === -1) {
			return false
		}
		books.splice(index, 1)
		return true
	}
}
