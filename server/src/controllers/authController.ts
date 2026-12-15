import type { Request, Response } from 'express'
import { authService } from '../auth/authService.js'
import {
	clearSessionCookie,
	sessionToken,
	setSessionCookie
} from '../auth/middleware.js'
import { csrfTokenFor, type Session } from '../auth/sessions.js'

export const authController = {
	async login(req: Request, res: Response) {
		const { email, password } = req.body as {
			email: string
			password: string
		}
		const { user, token, csrfToken, expiresAt } = await authService.login(
			email,
			password
		)
		setSessionCookie(res, token, expiresAt)
		res.json({ user, csrfToken })
	},

	me(req: Request, res: Response) {
		const session = res.locals.session as Session
		const token = sessionToken(req)
		if (!token) {
			throw new Error('Session token is missing after authentication')
		}
		res.json({ user: session.user, csrfToken: csrfTokenFor(token) })
	},

	async logout(req: Request, res: Response) {
		const token = sessionToken(req)
		if (token) {
			await authService.logout(token)
		}
		clearSessionCookie(res)
		res.status(204).end()
	}
}
