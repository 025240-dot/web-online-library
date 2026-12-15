import { createBook } from '../api/books'
import { BookForm, type FormValues } from '../components/BookForm'

async function addBook(values: FormValues): Promise<void> {
	// The form is validated before this call, so the genre is selected
	if (!values.genre) return

	await createBook({
		title: values.title,
		author: values.author,
		year: Number(values.year),
		genres: [values.genre],
		description: values.description
	})
}

export function AddBookPage() {
	return (
		<>
			<h1>Add a new book</h1>
			<p>Fill in the form below. The book is saved on the server.</p>
			<BookForm onSubmit={addBook} />
		</>
	)
}
