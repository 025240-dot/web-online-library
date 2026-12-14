import { getElement } from './dom'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'
const root = document.documentElement
const toggle = getElement('.theme-toggle', HTMLButtonElement)
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')

function isTheme(value: unknown): value is Theme {
	return value === 'light' || value === 'dark'
}

function readSavedTheme(): Theme | null {
	try {
		const saved = localStorage.getItem(STORAGE_KEY)
		return isTheme(saved) ? saved : null
	} catch {
		// Storage can be blocked by browser settings
		return null
	}
}

function saveTheme(theme: Theme): void {
	try {
		localStorage.setItem(STORAGE_KEY, theme)
	} catch {
		// The theme still works, it is just not remembered
	}
}

function getSystemTheme(): Theme {
	return systemTheme.matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme): void {
	root.dataset.theme = theme
	toggle.setAttribute('aria-pressed', String(theme === 'dark'))
}

applyTheme(readSavedTheme() ?? getSystemTheme())

toggle.addEventListener('click', () => {
	const next: Theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
	applyTheme(next)
	saveTheme(next)
})

// Until the user makes a choice, follow the system setting
systemTheme.addEventListener('change', () => {
	if (readSavedTheme() === null) {
		applyTheme(getSystemTheme())
	}
})
