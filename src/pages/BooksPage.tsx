import { useEffect, useMemo, useState } from 'react'
import { fetchBooks } from '../api/books'
import { BookList } from '../components/BookList'
import { BookModal } from '../components/BookModal'
import type { Book, Genre } from '../types/book'
import type { LoadState } from '../types/state'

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
				const books = await fetchBooks(controller.signal)
				setState({ status: 'success', data: books })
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
			const matchesGenre = !genre || book.genres.includes(genre)
			return matchesSearch && matchesGenre
		})
	}, [state, search, genre])

	if (state.status === 'loading') {
		return (
			<>
				<h1>Book catalog</h1>
				<p role="status">Loading books…</p>
				<ul
					className="cards"
					aria-hidden="true"
				>
					{Array.from({ length: 4 }, (_, index) => (
						<li
							key={index}
							className="card card-skeleton"
						/>
					))}
				</ul>
			</>
		)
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
