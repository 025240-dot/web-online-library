import type { User } from '../types/user'
import { parseUser } from '../validation/users'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

// Kept in memory only: localStorage/sessionStorage are readable by injected scripts.
let csrfToken: string | null = null

export function getCsrfToken(): string | null {
	return csrfToken
}

async function errorMessage(response: Response): Promise<string> {
	try {
		const body = (await response.json()) as {
			error?: { message?: unknown }
		}
		if (typeof body.error?.message === 'string') {
			return body.error.message
		}
	} catch {
		/* the response had no JSON body */
	}
	return `Server answered with status ${response.status}`
}

export async function loginRequest(
	email: string,
	password: string
): Promise<User> {
	const response = await fetch(`${API_URL}/auth/login`, {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email, password })
	})

	if (!response.ok) {
		throw new Error(await errorMessage(response))
	}

	const body = (await response.json()) as {
		user?: unknown
		csrfToken?: unknown
	}
	if (typeof body.csrfToken !== 'string') {
		throw new Error('Server did not return a CSRF token')
	}
	csrfToken = body.csrfToken
	return parseUser(body.user)
}

export async function fetchMe(): Promise<User | null> {
	const response = await fetch(`${API_URL}/auth/me`, {
		credentials: 'include'
	})
	if (response.status === 401) {
		csrfToken = null
		return null
	}
	if (!response.ok) {
		throw new Error(await errorMessage(response))
	}

	const body = (await response.json()) as {
		user?: unknown
		csrfToken?: unknown
	}
	if (typeof body.csrfToken !== 'string') {
		throw new Error('Server did not return a CSRF token')
	}
	csrfToken = body.csrfToken
	return parseUser(body.user)
}

export async function logoutRequest(): Promise<void> {
	const token = csrfToken
	csrfToken = null
	await fetch(`${API_URL}/auth/logout`, {
		method: 'POST',
		credentials: 'include',
		headers: token ? { 'X-CSRF-Token': token } : {}
	})
}
