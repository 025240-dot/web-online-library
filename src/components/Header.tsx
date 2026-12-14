import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'

function getSystemTheme(): Theme {
	return window.matchMedia('(prefers-color-scheme: dark)').matches
		? 'dark'
		: 'light'
}

function readSavedTheme(): Theme | null {
	try {
		const saved = localStorage.getItem(STORAGE_KEY)
		return saved === 'light' || saved === 'dark' ? saved : null
	} catch {
		return null
	}
}

export function Header() {
	const [theme, setTheme] = useState<Theme>(
		() => readSavedTheme() ?? getSystemTheme()
	)

	useEffect(() => {
		document.documentElement.dataset.theme = theme
		try {
			localStorage.setItem(STORAGE_KEY, theme)
		} catch {
			/* ignore */
		}
	}, [theme])

	const toggleTheme = () => {
		setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))
	}

	return (
		<header>
			<p className="logo">
				<img
					src={`${import.meta.env.BASE_URL}images/logo.svg`}
					alt=""
					width={32}
					height={32}
				/>
				Online Library
			</p>
			<nav aria-label="Main">
				<ul>
					<li>
						<NavLink
							to="/"
							end
						>
							Home
						</NavLink>
					</li>
					<li>
						<NavLink to="/books">Books</NavLink>
					</li>
					<li>
						<NavLink to="/add">Add book</NavLink>
					</li>
				</ul>
			</nav>
			<button
				type="button"
				className="theme-toggle"
				aria-pressed={theme === 'dark'}
				onClick={toggleTheme}
			>
				{theme === 'dark' ? 'Light theme' : 'Dark theme'}
			</button>
		</header>
	)
}
