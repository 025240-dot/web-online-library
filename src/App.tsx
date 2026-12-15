import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { BooksPage } from './pages/BooksPage'
import { BookDetailPage } from './pages/BookDetailPage'
import { AddBookPage } from './pages/AddBookPage'
import { LoginPage } from './pages/LoginPage'
import { RequireAdmin } from './components/RequireAdmin'

export function App() {
	return (
		<BrowserRouter basename={import.meta.env.BASE_URL}>
			<Routes>
				<Route
					path="/"
					element={<Layout />}
				>
					<Route
						index
						element={<HomePage />}
					/>
					<Route
						path="books"
						element={<BooksPage />}
					/>
					<Route
						path="books/:id"
						element={<BookDetailPage />}
					/>
					<Route
						path="add"
						element={
							<RequireAdmin>
								<AddBookPage />
							</RequireAdmin>
						}
					/>
					<Route
						path="login"
						element={<LoginPage />}
					/>
					<Route
						path="*"
						element={<p>Page not found</p>}
					/>
				</Route>
			</Routes>
		</BrowserRouter>
	)
}
