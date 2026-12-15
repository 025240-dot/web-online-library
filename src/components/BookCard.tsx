import { Link } from 'react-router-dom'
import { formatGenres, type Book } from '../types/book'

interface BookCardProps {
	book: Book
	onOpen: ((book: Book) => void) | undefined
}

export function BookCard({ book, onOpen }: BookCardProps) {
	return (
		<li className="card">
			{book.cover && (
				<img
					src={book.cover}
					alt={book.coverAlt}
					width={60}
					height={90}
					loading="lazy"
					decoding="async"
				/>
			)}
			<h2>
				<Link to={`/books/${book.id}`}>{book.title}</Link>
			</h2>
			<p>{book.description}</p>
			<div className="card-footer">
				<p>
					{book.author}, {book.year}. {formatGenres(book.genres)}
				</p>
				{onOpen && (
					<button
						type="button"
						className="card-action"
						onClick={() => onOpen(book)}
					>
						Quick view<span className="visually-hidden"> of {book.title}</span>
					</button>
				)}
			</div>
		</li>
	)
}
