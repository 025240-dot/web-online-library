const STORAGE_KEY = 'theme'
const root = document.documentElement
const toggle = document.querySelector('.theme-toggle')
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')

function readSavedTheme() {
	try {
		const saved = localStorage.getItem(STORAGE_KEY)
		return saved === 'light' || saved === 'dark' ? saved : null
	} catch {
		// Storage can be blocked by browser settings
		return null
	}
}

function saveTheme(theme) {
	try {
		localStorage.setItem(STORAGE_KEY, theme)
	} catch {
		// The theme still works, it is just not remembered
	}
}

function getSystemTheme() {
	return systemTheme.matches ? 'dark' : 'light'
}

function applyTheme(theme) {
	root.dataset.theme = theme
	toggle.setAttribute('aria-pressed', String(theme === 'dark'))
}

applyTheme(readSavedTheme() ?? getSystemTheme())

toggle.addEventListener('click', () => {
	const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
	applyTheme(next)
	saveTheme(next)
})

// Until the user makes a choice, follow the system setting
systemTheme.addEventListener('change', () => {
	if (readSavedTheme() === null) {
		applyTheme(getSystemTheme())
	}
})
