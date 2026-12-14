const DATA_URL = 'data/books.json'

const GENRE_LABELS = {
	novel: 'Novel',
	poetry: 'Poetry',
	'science-fiction': 'Science fiction',
	'non-fiction': 'Non-fiction'
}

const filtersForm = document.querySelector('#filters')
const searchInput = document.querySelector('#search')
const genreSelect = document.querySelector('#genre-filter')
const statusBox = document.querySelector('#status')
const statusText = document.querySelector('#status-text')
const retryButton = document.querySelector('#retry')
const list = document.querySelector('#book-list')

const dialog = document.querySelector('#book-dialog')
const dialogCover = document.querySelector('#dialog-cover')
const dialogTitle = document.querySelector('#dialog-title')
const dialogMeta = document.querySelector('#dialog-meta')
const dialogDescription = document.querySelector('#dialog-description')
const dialogLink = document.querySelector('#dialog-link')
const dialogClose = document.querySelector('#dialog-close')

let books = []
let isLoaded = false
let loadController = null
let dialogOpener = null

/* ---------- Helpers ---------- */

function createElement(tag, className, text) {
	const element = document.createElement(tag)
	if (className) {
		element.className = className
	}
	if (text) {
		element.textContent = text
	}
	return element
}

function describeBook(book) {
	const genre = GENRE_LABELS[book.genre] ?? book.genre
	return `${book.author}, ${book.year}. ${genre}`
}

// Only web links are allowed, so data cannot inject a javascript: link
function isWebUrl(value) {
	try {
		const { protocol } = new URL(value)
		return protocol === 'https:' || protocol === 'http:'
	} catch {
		return false
	}
}

/* ---------- Status messages ---------- */

function showStatus(message, canRetry = false) {
	statusText.textContent = message
	retryButton.hidden = !canRetry
}

/* ---------- Cards ---------- */

function createCard(book) {
	const card = createElement('li', 'card')
	card.dataset.id = book.id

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

function getVisibleBooks() {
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

function render() {
	const visible = getVisibleBooks()
	list.replaceChildren(...visible.map(createCard))

	if (visible.length === 0) {
		showStatus('No books found. Try another search or genre.')
	} else {
		showStatus(`Showing ${visible.length} of ${books.length} books.`)
	}
}

/* ---------- Loading data ---------- */

async function loadBooks() {
	// A new request cancels the previous one that is still running
	loadController?.abort()
	loadController = new AbortController()
	isLoaded = false

	list.replaceChildren()
	showStatus('Loading books...')

	try {
		const response = await fetch(DATA_URL, { signal: loadController.signal })
		// fetch does not fail on 404 or 500, so ok must be checked
		if (!response.ok) {
			throw new Error(`Server answered with status ${response.status}`)
		}
		const data = await response.json()
		if (!Array.isArray(data)) {
			throw new Error('Unexpected data format')
		}
		books = data
		isLoaded = true
		render()
	} catch (error) {
		if (error.name === 'AbortError') {
			return
		}
		console.error(error)
		showStatus('Could not load the books. Please try again.', true)
	}
}

/* ---------- Dialog ---------- */

function openDialog(book, opener) {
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
	const button = event.target.closest('[data-action="details"]')
	if (!button) {
		return
	}
	const id = Number(button.closest('.card').dataset.id)
	const book = books.find(item => item.id === id)
	if (book) {
		openDialog(book, button)
	}
})

// The form has two controls, so one listener handles both
filtersForm.addEventListener('input', () => {
	// While loading or after an error there is nothing to filter yet
	if (isLoaded) {
		render()
	}
})
filtersForm.addEventListener('submit', event => event.preventDefault())

retryButton.addEventListener('click', loadBooks)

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

loadBooks()
