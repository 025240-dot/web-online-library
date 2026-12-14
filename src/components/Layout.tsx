import { Outlet } from 'react-router-dom'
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
			<footer>
				<p>Online Library, a web programming course project.</p>
			</footer>
		</>
	)
}
