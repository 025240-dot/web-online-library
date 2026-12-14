import { getElement } from './dom'
import { GENRE_LABELS, type Book } from './types/book'
import type { LoadState } from './types/state'
import { parseBooks } from './validation/books'

const DATA_URL = `${import.meta.env.BASE_URL}data/books.json`

const filtersForm = getElement('#filters', HTMLFormElement)
const searchInput = getElement('#search', HTMLInputElement)
const genreSelect = getElement('#genre-filter', HTMLSelectElement)
const statusText = getElement('#status-text', HTMLParagraphElement)
const retryButton = getElement('#retry', HTMLButtonElement)
const list = getElement('#book-list', HTMLUListElement)

const dialog = getElement('#book-dialog', HTMLDialogElement)
const dialogCover = getElement('#dialog-cover', HTMLImageElement)
const dialogTitle = getElement('#dialog-title', HTMLHeadingElement)
const dialogMeta = getElement('#dialog-meta', HTMLParagraphElement)
const dialogDescription = getElement(
	'#dialog-description',
	HTMLParagraphElement
)
const dialogLink = getElement('#dialog-link', HTMLAnchorElement)
const dialogClose = getElement('#dialog-close', HTMLButtonElement)

let state: LoadState<Book[]> = { status: 'loading' }
let loadController: AbortController | null = null
let dialogOpener: HTMLElement | null = null

/* ---------- Helpers ---------- */

function createElement<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	className = '',
	text = ''
): HTMLElementTagNameMap[K] {
	const element = document.createElement(tag)
	if (className) {
		element.className = className
	}
	if (text) {
		element.textContent = text
	}
	return element
}

function describeBook(book: Book): string {
	return `${book.author}, ${book.year}. ${GENRE_LABELS[book.genre]}`
}

// Only web links are allowed, so data cannot inject a javascript: link
function isWebUrl(value: string): boolean {
	try {
		const { protocol } = new URL(value)
		return protocol === 'https:' || protocol === 'http:'
	} catch {
		return false
	}
}

/* ---------- Status messages ---------- */

function showStatus(message: string, canRetry = false): void {
	statusText.textContent = message
	retryButton.hidden = !canRetry
}

/* ---------- Cards ---------- */

function createCard(book: Book): HTMLLIElement {
	const card = createElement('li', 'card')
	card.dataset.id = String(book.id)

	if (book.cover) {
		const cover = createElement('img')
		cover.src = book.cover
		cover.alt = book.coverAlt
		cover.width = 60
		cover.height = 90
		card.append(cover)
	}

	const footer = createElement('div', 'card-footer')
	const action = createElement('button', 'card-action', 'Details')
	action.type = 'button'
	action.dataset.action = 'details'
	action.append(
		createElement('span', 'visually-hidden', ` about ${book.title}`)
	)
	footer.append(createElement('p', '', describeBook(book)), action)

	card.append(
		createElement('h2', '', book.title),
		createElement('p', '', book.description),
		footer
	)
	return card
}

function getVisibleBooks(books: Book[]): Book[] {
	const query = searchInput.value.trim().toLowerCase()
	const genre = genreSelect.value

	return books.filter(book => {
		const matchesGenre = genre === '' || book.genre === genre
		const matchesText =
			book.title.toLowerCase().includes(query) ||
			book.author.toLowerCase().includes(query)
		return matchesGenre && matchesText
	})
}

function render(): void {
	switch (state.status) {
		case 'loading':
			list.replaceChildren()
			showStatus('Loading books...')
			break
		case 'error':
			list.replaceChildren()
			showStatus('Could not load the books. Please try again.', true)
			break
		case 'success': {
			const visible = getVisibleBooks(state.data)
			list.replaceChildren(...visible.map(createCard))
			showStatus(
				visible.length === 0
					? 'No books found. Try another search or genre.'
					: `Showing ${visible.length} of ${state.data.length} books.`
			)
			break
		}
	}
}

/* ---------- Loading data ---------- */

async function loadBooks(): Promise<void> {
	// A new request cancels the previous one that is still running
	loadController?.abort()
	loadController = new AbortController()
	state = { status: 'loading' }
	render()

	try {
		const response = await fetch(DATA_URL, { signal: loadController.signal })
		// fetch does not fail on 404 or 500, so ok must be checked
		if (!response.ok) {
			throw new Error(`Server answered with status ${response.status}`)
		}
		// The data is unknown until parseBooks has checked it
		const data: unknown = await response.json()
		state = { status: 'success', data: parseBooks(data) }
	} catch (error) {
		if (error instanceof DOMException && error.name === 'AbortError') {
			return
		}
		console.error(error)
		state = { status: 'error' }
	}

	render()
}

/* ---------- Dialog ---------- */

function openDialog(book: Book, opener: HTMLElement): void {
	dialogOpener = opener

	dialogTitle.textContent = book.title
	dialogMeta.textContent = describeBook(book)
	dialogDescription.textContent = book.description

	dialogCover.hidden = !book.cover
	if (book.cover) {
		dialogCover.src = book.cover
		dialogCover.alt = book.coverAlt
	}

	dialogLink.hidden = !isWebUrl(book.url)
	if (isWebUrl(book.url)) {
		dialogLink.href = book.url
	}

	dialog.showModal()
}

/* ---------- Events ---------- */

// One handler on the list serves all cards, even ones created later
list.addEventListener('click', event => {
	if (state.status !== 'success' || !(event.target instanceof Element)) {
		return
	}
	const button = event.target.closest<HTMLButtonElement>(
		'[data-action="details"]'
	)
	if (!button) {
		return
	}
	const id = Number(button.closest<HTMLElement>('.card')?.dataset.id)
	const book = state.data.find(item => item.id === id)
	if (book) {
		openDialog(book, button)
	}
})

// The form has two controls, so one listener handles both
filtersForm.addEventListener('input', () => {
	render()
})
filtersForm.addEventListener('submit', event => event.preventDefault())

retryButton.addEventListener('click', () => void loadBooks())

dialogClose.addEventListener('click', () => dialog.close())

// A click on the dark backdrop is a click on the dialog element itself
dialog.addEventListener('click', event => {
	if (event.target === dialog) {
		dialog.close()
	}
})

// Esc and the close button both end up here
dialog.addEventListener('close', () => {
	dialogOpener?.focus()
	dialogOpener = null
})

void loadBooks()
