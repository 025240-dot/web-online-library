import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { config } from '../config/index.js'
import { pool } from '../db/pool.js'
import type { User } from '../types/user.js'

export interface Session {
	id: string
	user: User
	expiresAt: Date
}

interface SessionRow {
	session_id: string
	expires_at: Date
	id: number
	name: string
	email: string
	role: User['role']
}

function hash(value: string): string {
	return createHash('sha256').update(value).digest('hex')
}

function randomToken(): string {
	return randomBytes(32).toString('base64url')
}

// The CSRF token is derived from the httpOnly session token. It stays stable
// across reloads and tabs and is never stored in the database.
export function csrfTokenFor(sessionToken: string): string {
	return createHash('sha256').update(`csrf:${sessionToken}`).digest('base64url')
}

export async function createSession(userId: number): Promise<{
	token: string
	csrfToken: string
	expiresAt: Date
}> {
	const token = randomToken()
	const expiresAt = new Date(
		Date.now() + config.sessionTtlDays * 24 * 60 * 60 * 1000
	)

	await pool.query(
		`INSERT INTO sessions (user_id, token_hash, expires_at)
		 VALUES ($1, $2, $3)`,
		[userId, hash(token), expiresAt]
	)

	return { token, csrfToken: csrfTokenFor(token), expiresAt }
}

export async function findSession(token: string): Promise<Session | undefined> {
	const { rows } = await pool.query<SessionRow>(
		`SELECT s.id AS session_id, s.expires_at,
		        u.id, u.name, u.email, u.role
		 FROM sessions s
		 JOIN users u ON u.id = s.user_id
		 WHERE s.token_hash = $1`,
		[hash(token)]
	)
	const row = rows[0]
	if (!row) {
		return undefined
	}

	if (row.expires_at.getTime() <= Date.now()) {
		await pool.query('DELETE FROM sessions WHERE id = $1', [row.session_id])
		return undefined
	}

	return {
		id: row.session_id,
		expiresAt: row.expires_at,
		user: {
			id: row.id,
			name: row.name,
			email: row.email,
			role: row.role
		}
	}
}

export function csrfMatches(token: string, expected: string): boolean {
	const left = Buffer.from(token)
	const right = Buffer.from(expected)
	return left.length === right.length && timingSafeEqual(left, right)
}

export async function deleteSession(token: string): Promise<void> {
	await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hash(token)])
}

export async function deleteExpiredSessions(): Promise<void> {
	await pool.query('DELETE FROM sessions WHERE expires_at <= now()')
}
