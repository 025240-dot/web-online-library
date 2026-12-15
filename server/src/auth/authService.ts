import { ApiError } from '../errors.js'
import { pool } from '../db/pool.js'
import type { User, UserRow } from '../types/user.js'
import { DUMMY_HASH, verifyPassword } from './passwords.js'
import {
	createSession,
	deleteExpiredSessions,
	deleteSession
} from './sessions.js'

function publicUser(row: UserRow): User {
	return { id: row.id, name: row.name, email: row.email, role: row.role }
}

export const authService = {
	async login(email: string, password: string) {
		const { rows } = await pool.query<UserRow>(
			`SELECT id, name, email, role, password_hash
			 FROM users WHERE lower(email) = lower($1)`,
			[email]
		)
		const user = rows[0]
		const valid = await verifyPassword(
			password,
			user?.password_hash ?? DUMMY_HASH
		)

		if (!user || !valid) {
			throw new ApiError(
				401,
				'INVALID_CREDENTIALS',
				'Invalid email or password'
			)
		}

		await deleteExpiredSessions()
		const session = await createSession(user.id)
		return { user: publicUser(user), ...session }
	},

	logout(token: string): Promise<void> {
		return deleteSession(token)
	}
}
