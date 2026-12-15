// Vercel runs this file as a serverless function. The Express application is
// compiled to dist by `pnpm build`; keeping the wrapper in JavaScript lets
// Vercel trace the compiled files and their dependencies.
import { app } from '../dist/app.js'

export default function handler(request, response) {
	// Vercel preserves the original path, so Express sees /api/v1/...
	app(request, response)
}
