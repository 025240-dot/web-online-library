import type { CookieOptions, Request, RequestHandler, Response } from 'express'
import { config } from '../config/index.js'
import { ApiError } from '../errors.js'
import {
	csrfMatches,
	csrfTokenFor,
	findSession,
	type Session
} from './sessions.js'

function cookieOptions(expiresAt?: Date): CookieOptions {
	return {
		httpOnly: true,
		secure: config.cookieSecure,
		sameSite: config.cookieSameSite,
		path: '/',
		...(expiresAt ? { expires: expiresAt } : {})
	}
}

export function sessionToken(req: Request): string | undefined {
	return req.cookies?.[config.cookieName] as string | undefined
}

export function setSessionCookie(
	res: Response,
	token: string,
	expiresAt: Date
): void {
	res.cookie(config.cookieName, token, cookieOptions(expiresAt))
}

export function clearSessionCookie(res: Response): void {
	res.clearCookie(config.cookieName, cookieOptions())
}

function unauthorized(): ApiError {
	return new ApiError(401, 'UNAUTHORIZED', 'Authentication required')
}

export const authenticate: RequestHandler = async (req, res, next) => {
	try {
		const token = sessionToken(req)
		if (!token) {
			throw unauthorized()
		}

		const session = await findSession(token)
		if (!session) {
			clearSessionCookie(res)
			throw unauthorized()
		}

		res.locals.user = session.user
		res.locals.session = session
		next()
	} catch (error) {
		next(error)
	}
}

export const requireAdmin: RequestHandler = (_req, res, next) => {
	const session = res.locals.session as Session | undefined
	if (!session) {
		next(unauthorized())
		return
	}
	if (session.user.role !== 'admin') {
		next(new ApiError(403, 'FORBIDDEN', 'Administrator role required'))
		return
	}
	next()
}

// Cookie authentication needs CSRF protection. The token is issued with the
// session and sent only in a custom header, which a cross-site form cannot set.
export const requireCsrf: RequestHandler = (req, res, next) => {
	const origin = req.get('origin')
	if (origin && !config.corsOrigins.includes(origin)) {
		next(new ApiError(403, 'FORBIDDEN', 'Origin is not allowed'))
		return
	}

	const session = res.locals.session as Session | undefined
	const token = req.get('x-csrf-token')
	const sessionId = sessionToken(req)
	if (
		!session ||
		!token ||
		!sessionId ||
		!csrfMatches(token, csrfTokenFor(sessionId))
	) {
		next(new ApiError(403, 'FORBIDDEN', 'Invalid CSRF token'))
		return
	}
	next()
}
