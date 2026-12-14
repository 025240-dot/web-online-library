import { defineConfig } from 'vite'

export default defineConfig({
	// Relative paths work on GitHub Pages, where the site is in a subfolder
	base: './',
	build: {
		// These browsers support light-dark(), so the CSS is not rewritten
		cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
		rolldownOptions: {
			// Every HTML page has to be listed, or only index.html is built
			input: ['index.html', 'books.html', 'add-book.html']
		}
	}
})
