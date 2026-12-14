import { useEffect, useMemo, useState } from 'react'
import { BookList } from '../components/BookList'
import { BookModal } from '../components/BookModal'
import type { Book, Genre } from '../types/book'
import type { LoadState } from '../types/state'
import { parseBooks } from '../validation/books'

const DATA_URL = `${import.meta.env.BASE_URL}data/books.json`

export function BooksPage() {
	const [state, setState] = useState<LoadState<Book[]>>({ status: 'loading' })
	const [search, setSearch] = useState('')
	const [genre, setGenre] = useState<Genre | ''>('')
	const [selectedBook, setSelectedBook] = useState<Book | null>(null)

	useEffect(() => {
		const controller = new AbortController()

		async function load() {
			setState({ status: 'loading' })
			try {
				const response = await fetch(DATA_URL, { signal: controller.signal })
				if (!response.ok) {
					throw new Error(`Server answered with status ${response.status}`)
				}
				const data: unknown = await response.json()
				setState({ status: 'success', data: parseBooks(data) })
			} catch (error) {
				if (error instanceof DOMException && error.name === 'AbortError') {
					return
				}
				console.error(error)
				setState({ status: 'error' })
			}
		}

		load()

		return () => {
			controller.abort()
		}
	}, [])

	const filteredBooks = useMemo(() => {
		if (state.status !== 'success') return []
		const query = search.trim().toLowerCase()
		return state.data.filter(book => {
			const matchesSearch =
				!query ||
				book.title.toLowerCase().includes(query) ||
				book.author.toLowerCase().includes(query)
			const matchesGenre = !genre || book.genre === genre
			return matchesSearch && matchesGenre
		})
	}, [state, search, genre])

	if (state.status === 'loading') {
		return <p role="status">Loading books…</p>
	}

	if (state.status === 'error') {
		return (
			<div role="alert">
				<p>Failed to load books.</p>
				<button
					type="button"
					onClick={() => window.location.reload()}
				>
					Try again
				</button>
			</div>
		)
	}

	return (
		<>
			<BookList
				books={filteredBooks}
				search={search}
				genre={genre}
				onSearchChange={setSearch}
				onGenreChange={setGenre}
				onOpenBook={setSelectedBook}
			/>
			<BookModal
				book={selectedBook}
				onClose={() => setSelectedBook(null)}
			/>
		</>
	)
}
