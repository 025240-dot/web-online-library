import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ApiError } from '../errors.js'

export const routeNotFound: RequestHandler = req => {
	throw new ApiError(404, 'NOT_FOUND', `Route ${req.path} does not exist`)
}

function toApiError(error: unknown): ApiError {
	if (error instanceof ApiError) {
		return error
	}
	// Errors of express.json() carry their own 4xx status
	const status = (error as { status?: number }).status
	if (status && status >= 400 && status < 500) {
		return new ApiError(status, 'BAD_REQUEST', 'Invalid request body')
	}
	// Details stay in the server log and are not sent to the client
	console.error(error)
	return new ApiError(500, 'INTERNAL_ERROR', 'Internal server error')
}

// Express recognises an error handler by its four parameters
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
	const { status, code, message, fields } = toApiError(error)
	res.status(status).json({ error: { code, message, fields } })
}
