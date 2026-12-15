import type { Book, Genre } from '../types/book'
import { parseBook, parseBooks } from '../validation/books'
import { getCsrfToken } from './auth'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

// Local covers must not depend on the address of the current page
function withBaseUrl(book: Book): Book {
	if (!book.cover || /^https?:/.test(book.cover)) {
		return book
	}
	return { ...book, cover: `${import.meta.env.BASE_URL}${book.cover}` }
}

export interface NewBook {
	title: string
	author: string
	year: number
	genres: Genre[]
	description: string
}

export async function fetchBooks(signal: AbortSignal): Promise<Book[]> {
	const response = await fetch(`${API_URL}/books?limit=100`, { signal })
	if (!response.ok) {
		throw new Error(`Server answered with status ${response.status}`)
	}
	const body = (await response.json()) as { data?: unknown }
	return parseBooks(body.data).map(withBaseUrl)
}

// Returns null when the server has no book with this id
export async function fetchBook(
	id: string,
	signal: AbortSignal
): Promise<Book | null> {
	const response = await fetch(`${API_URL}/books/${encodeURIComponent(id)}`, {
		signal
	})
	if (response.status === 404 || response.status === 400) {
		return null
	}
	if (!response.ok) {
		throw new Error(`Server answered with status ${response.status}`)
	}
	return withBaseUrl(parseBook(await response.json()))
}

export async function createBook(book: NewBook): Promise<Book> {
	const csrfToken = getCsrfToken()
	const response = await fetch(`${API_URL}/books`, {
		method: 'POST',
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json',
			...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
		},
		body: JSON.stringify(book)
	})
	if (!response.ok) {
		throw new Error(`Server answered with status ${response.status}`)
	}
	return parseBook(await response.json())
}
