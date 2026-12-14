import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { GENRE_LABELS, type Book } from '../types/book'
import type { LoadState } from '../types/state'
import { parseBooks } from '../validation/books'

const DATA_URL = `${import.meta.env.BASE_URL}data/books.json`

export function BookDetailPage() {
	const { id } = useParams<{ id: string }>()
	const [state, setState] = useState<LoadState<Book | null>>({
		status: 'loading'
	})

	useEffect(() => {
		const controller = new AbortController()

		async function load() {
			setState({ status: 'loading' })
			try {
				const response = await fetch(DATA_URL, { signal: controller.signal })
				if (!response.ok) throw new Error('Failed to fetch')
				const data: unknown = await response.json()
				const books = parseBooks(data)
				const book = books.find(b => String(b.id) === id) ?? null
				setState({ status: 'success', data: book })
			} catch (error) {
				if (error instanceof DOMException && error.name === 'AbortError') return
				setState({ status: 'error' })
			}
		}

		load()
		return () => controller.abort()
	}, [id])

	if (state.status === 'loading') return <p>Loading…</p>
	if (state.status === 'error') return <p role="alert">Failed to load book.</p>
	if (!state.data) {
		return (
			<>
				<p>Book not found.</p>
				<p>
					<Link to="/books">← Back to catalog</Link>
				</p>
			</>
		)
	}

	const book = state.data

	return (
		<article>
			<p>
				<Link to="/books">← Back to catalog</Link>
			</p>
			{book.cover && (
				<img
					src={book.cover}
					alt={book.coverAlt}
					width={200}
					height={300}
				/>
			)}
			<h1>{book.title}</h1>
			<p>
				{book.author}, {book.year}. {GENRE_LABELS[book.genre]}
			</p>
			<p>{book.description}</p>
			{book.url && (
				<p>
					<a
						href={book.url}
						target="_blank"
						rel="noopener noreferrer"
					>
						More information
					</a>
				</p>
			)}
		</article>
	)
}
