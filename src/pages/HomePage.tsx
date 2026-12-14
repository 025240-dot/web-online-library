export function HomePage() {
	return (
		<>
			<h1>Welcome to Online Library</h1>

			<section aria-labelledby="about-title">
				<h2 id="about-title">About the project</h2>
				<p>
					Online Library is a web application for keeping a collection of books
					in one place. It helps readers find books, see their details and track
					what they have read.
				</p>
			</section>

			<section aria-labelledby="features-title">
				<h2 id="features-title">Planned features</h2>
				<ul>
					<li>Browse the book catalog</li>
					<li>Search books by title or author</li>
					<li>Filter books by genre</li>
					<li>View book details</li>
					<li>Add, edit and delete books</li>
					<li>Mark books as read or unread</li>
					<li>Sign in to manage the library</li>
				</ul>
			</section>
		</>
	)
}
