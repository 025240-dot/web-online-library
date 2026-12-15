import { Outlet } from 'react-router-dom'
import { GENRE_LABELS } from '../types/book'
import { Header } from './Header'

export function Layout() {
	return (
		<>
			<a
				className="skip-link"
				href="#main"
			>
				Skip to main content
			</a>
			<Header />
			<main
				id="main"
				tabIndex={-1}
			>
				<Outlet />
			</main>
			<aside aria-labelledby="aside-title">
				<h2 id="aside-title">Genres</h2>
				<ul>
					{Object.entries(GENRE_LABELS).map(([genre, label]) => (
						<li key={genre}>{label}</li>
					))}
				</ul>
			</aside>
			<footer>
				<p>Online Library, a web programming course project.</p>
			</footer>
		</>
	)
}
