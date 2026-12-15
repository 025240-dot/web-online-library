import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ApiError } from '../errors.js'

export const routeNotFound: RequestHandler = req => {
	throw new ApiError(404, 'NOT_FOUND', `Route ${req.path} does not exist`)
}

const DATABASE_ERRORS: Record<string, ApiError> = {
	'23505': new ApiError(
		409,
		'CONFLICT',
		'A record with the same value already exists'
	),
	'23503': new ApiError(
		409,
		'CONFLICT',
		'The record is still referenced by another record'
	),
	'23502': new ApiError(422, 'VALIDATION_ERROR', 'A required value is missing'),
	'23514': new ApiError(
		422,
		'VALIDATION_ERROR',
		'A value violates a database constraint'
	),
	'22P02': new ApiError(400, 'BAD_REQUEST', 'Invalid value format')
}

function toApiError(error: unknown): ApiError {
	if (error instanceof ApiError) {
		return error
	}
	// PostgreSQL keeps its SQLSTATE in the code property. Constraint violations
	// are expected and get a client-friendly status instead of a 500.
	const databaseError = DATABASE_ERRORS[(error as { code?: string }).code ?? '']
	if (databaseError) {
		return databaseError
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
