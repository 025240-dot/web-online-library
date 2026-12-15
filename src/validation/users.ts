import type { Role, User } from '../types/user'

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null
}

function isRole(value: unknown): value is Role {
	return value === 'admin' || value === 'reader'
}

export function parseUser(data: unknown): User {
	if (
		!isRecord(data) ||
		typeof data.id !== 'number' ||
		typeof data.name !== 'string' ||
		typeof data.email !== 'string' ||
		!isRole(data.role)
	) {
		throw new Error('Invalid user data')
	}
	return {
		id: data.id,
		name: data.name,
		email: data.email,
		role: data.role
	}
}
