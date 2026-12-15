import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchBook } from '../api/books'
import { formatGenres, type Book } from '../types/book'
import type { LoadState } from '../types/state'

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
				const book = await fetchBook(id ?? '', controller.signal)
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
		<article className="card">
			<p>
				<Link to="/books">← Back to catalog</Link>
			</p>
			{book.cover && (
				<img
					src={book.cover}
					alt={book.coverAlt}
					width={120}
					height={180}
					decoding="async"
				/>
			)}
			<h1>{book.title}</h1>
			<p>
				{book.author}, {book.year}. {formatGenres(book.genres)}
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
