import type { RequestHandler } from 'express'

export const logger: RequestHandler = (req, res, next) => {
	const start = Date.now()
	res.on('finish', () => {
		const time = Date.now() - start
		console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${time}ms`)
	})
	next()
}
