import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
	plugins: [react()],
	// Relative paths work on GitHub Pages, where the site is in a subfolder
	base: '/web-online-library/',
	build: {
		// These browsers support light-dark(), so the CSS is not rewritten
		cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5']
	}
})
