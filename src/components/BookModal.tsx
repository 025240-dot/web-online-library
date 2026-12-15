import { useEffect, useRef } from 'react'
import { formatGenres, type Book } from '../types/book'

interface BookModalProps {
	book: Book | null
	onClose: () => void
}

export function BookModal({ book, onClose }: BookModalProps) {
	const dialogRef = useRef<HTMLDialogElement>(null)

	useEffect(() => {
		const dialog = dialogRef.current
		if (!dialog) return

		if (book) {
			dialog.showModal()
		} else {
			dialog.close()
		}
	}, [book])

	if (!book) return null

	return (
		<dialog
			ref={dialogRef}
			onClose={onClose}
			onClick={e => {
				if (e.target === dialogRef.current) onClose()
			}}
		>
			<div className="dialog-body">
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
				<h2>{book.title}</h2>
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
				<button
					type="button"
					onClick={onClose}
				>
					Close
				</button>
			</div>
		</dialog>
	)
}
