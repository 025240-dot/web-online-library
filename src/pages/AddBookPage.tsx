import { BookForm } from '../components/BookForm'

export function AddBookPage() {
	return (
		<>
			<h1>Add a new book</h1>
			<p>Fill in the form below. Validation runs on the client.</p>
			<BookForm />
		</>
	)
}
