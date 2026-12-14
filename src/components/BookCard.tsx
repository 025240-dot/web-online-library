import { Link } from 'react-router-dom'
import { GENRE_LABELS, type Book } from '../types/book'

interface BookCardProps {
	book: Book
	onOpen: ((book: Book) => void) | undefined
}

export function BookCard({ book, onOpen }: BookCardProps) {
	return (
		<li className="book-card">
			{book.cover ? (
				<img
					src={book.cover}
					alt={book.coverAlt}
					width={120}
					height={180}
				/>
			) : (
				<div
					className="book-card__placeholder"
					aria-hidden="true"
				/>
			)}
			<div className="book-card__body">
				<h3>
					<Link to={`/books/${book.id}`}>{book.title}</Link>
				</h3>
				<p className="book-card__meta">
					{book.author}, {book.year}. {GENRE_LABELS[book.genre]}
				</p>
				<p className="book-card__description">{book.description}</p>
				{onOpen && (
					<button
						type="button"
						onClick={() => onOpen(book)}
					>
						Quick view
					</button>
				)}
			</div>
		</li>
	)
}
