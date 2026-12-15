import type { RequestHandler } from 'express'
import { ApiError, type FieldError } from '../errors.js'
import {
	GENRES,
	SORT_FIELDS,
	type Genre,
	type ListQuery
} from '../types/book.js'

function isOneOf<T extends string>(
	values: readonly T[],
	value: unknown
): value is T {
	return values.includes(value as T)
}

function invalid(fields: FieldError[]): ApiError {
	return new ApiError(422, 'VALIDATION_ERROR', 'Validation failed', fields)
}

function isWebUrl(value: string): boolean {
	return URL.canParse(value) && /^https?:/.test(value)
}

function isCoverPath(value: string): boolean {
	return (
		value === '' ||
		/^images\/[\w.-]+\.(jpe?g|png|webp|avif)$/i.test(value) ||
		isWebUrl(value)
	)
}

// Checks the body of POST and PUT and keeps only the known fields
export const validateBook: RequestHandler = (req, _res, next) => {
	const body = (req.body ?? {}) as Record<string, unknown>
	const fields: FieldError[] = []

	const text = (field: string, max: number): string => {
		const value = body[field]
		const trimmed = typeof value === 'string' ? value.trim() : ''
		if (!trimmed || trimmed.length > max) {
			fields.push({ field, message: `Required, up to ${max} characters` })
		}
		return trimmed
	}

	const title = text('title', 150)
	const author = text('author', 100)
	const description = text('description', 1000)
	const { year } = body
	const url = body.url ?? ''
	const cover = body.cover ?? null
	const maxYear = new Date().getFullYear()
	const rawGenres = body.genres
	const genres: Genre[] = []
	const genresAreValid =
		Array.isArray(rawGenres) &&
		rawGenres.length > 0 &&
		rawGenres.length <= GENRES.length &&
		rawGenres.every(genre => isOneOf(GENRES, genre)) &&
		new Set(rawGenres).size === rawGenres.length

	if (!genresAreValid) {
		fields.push({
			field: 'genres',
			message: `One or more of: ${GENRES.join(', ')}`
		})
	} else {
		genres.push(...(rawGenres as Genre[]))
	}

	if (
		typeof year !== 'number' ||
		!Number.isInteger(year) ||
		year < 1000 ||
		year > maxYear
	) {
		fields.push({
			field: 'year',
			message: `Integer from 1000 to ${maxYear}`
		})
	}
	if (typeof url !== 'string' || (url && !isWebUrl(url))) {
		fields.push({ field: 'url', message: 'Must be an http(s) link' })
	}
	if (
		cover !== null &&
		(typeof cover !== 'string' || (cover !== '' && !isCoverPath(cover)))
	) {
		fields.push({
			field: 'cover',
			message: 'Must be null, an http(s) link or a local images/ path'
		})
	}

	if (fields.length > 0) {
		throw invalid(fields)
	}

	req.body = {
		title,
		author,
		description,
		year,
		genres,
		url,
		cover,
		coverAlt: cover ? `Cover of ${title}` : ''
	}
	next()
}

const EMAIL_FORMAT = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const validateLogin: RequestHandler = (req, _res, next) => {
	const body = (req.body ?? {}) as Record<string, unknown>
	const email =
		typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
	const password = typeof body.password === 'string' ? body.password : ''
	const fields: FieldError[] = []

	if (!EMAIL_FORMAT.test(email) || email.length > 255) {
		fields.push({ field: 'email', message: 'Enter a valid email address' })
	}
	if (password.length < 8 || password.length > 200) {
		fields.push({
			field: 'password',
			message: 'Password must be from 8 to 200 characters'
		})
	}

	if (fields.length > 0) {
		throw invalid(fields)
	}

	req.body = { email, password }
	next()
}

export const validateId: RequestHandler<{ id: string }> = (req, _res, next) => {
	if (!/^[1-9]\d*$/.test(req.params.id)) {
		throw new ApiError(400, 'BAD_REQUEST', 'Id must be a positive integer')
	}
	next()
}

export const validateListQuery: RequestHandler = (req, res, next) => {
	const {
		page = '1',
		limit = '10',
		search = '',
		genre = '',
		sort = 'id',
		order = 'asc'
	} = req.query
	const fields: FieldError[] = []

	const pageNumber = Number(page)
	const limitNumber = Number(limit)
	if (!Number.isInteger(pageNumber) || pageNumber < 1) {
		fields.push({ field: 'page', message: 'Positive integer' })
	}
	if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 100) {
		fields.push({ field: 'limit', message: 'Integer from 1 to 100' })
	}
	if (typeof search !== 'string') {
		fields.push({ field: 'search', message: 'Must be a string' })
	}
	if (genre !== '' && !isOneOf(GENRES, genre)) {
		fields.push({ field: 'genre', message: `One of: ${GENRES.join(', ')}` })
	}
	if (!isOneOf(SORT_FIELDS, sort)) {
		fields.push({ field: 'sort', message: SORT_FIELDS.join(', ') })
	}
	if (order !== 'asc' && order !== 'desc') {
		fields.push({ field: 'order', message: 'asc or desc' })
	}

	if (fields.length > 0) {
		throw invalid(fields)
	}

	// req.query is read-only in Express 5, so the result goes to res.locals
	res.locals.query = {
		page: pageNumber,
		limit: limitNumber,
		search: String(search).trim(),
		genre: genre || undefined,
		sort,
		order
	} as ListQuery
	next()
}
