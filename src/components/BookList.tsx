import { GENRE_LABELS, type Book, type Genre } from '../types/book'
import { BookCard } from './BookCard'

interface BookListProps {
	books: Book[]
	search: string
	genre: Genre | ''
	onSearchChange: (value: string) => void
	onGenreChange: (value: Genre | '') => void
	onOpenBook?: (book: Book) => void
}

export function BookList({
	books,
	search,
	genre,
	onSearchChange,
	onGenreChange,
	onOpenBook
}: BookListProps) {
	return (
		<>
			<h1>Book catalog</h1>

			<form
				className="filters"
				onSubmit={e => e.preventDefault()}
			>
				<label>
					Search
					<input
						type="search"
						value={search}
						onChange={e => onSearchChange(e.target.value)}
						placeholder="Title or author"
					/>
				</label>

				<label>
					Genre
					<select
						value={genre}
						onChange={e => onGenreChange(e.target.value as Genre | '')}
					>
						<option value="">All genres</option>
						{(Object.keys(GENRE_LABELS) as Genre[]).map(g => (
							<option
								key={g}
								value={g}
							>
								{GENRE_LABELS[g]}
							</option>
						))}
					</select>
				</label>
			</form>

			{books.length === 0 ? (
				<p className="status">No books match the current filters.</p>
			) : (
				<ul className="cards">
					{books.map(book => (
						<BookCard
							key={book.id}
							book={book}
							onOpen={onOpenBook}
						/>
					))}
				</ul>
			)}
		</>
	)
}
