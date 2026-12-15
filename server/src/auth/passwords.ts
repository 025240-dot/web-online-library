import bcrypt from 'bcryptjs'

const ROUNDS = 12

// A real hash is compared even when the email does not exist, so response time
// does not reveal whether an account is registered.
export const DUMMY_HASH =
	'$2b$12$o59MYoqkSgmrjbqm7JN9/OSrRJWq9NbJWAfXOy.zRn2VrHI4ZCgNq'

export function hashPassword(password: string): Promise<string> {
	return bcrypt.hash(password, ROUNDS)
}

export function verifyPassword(
	password: string,
	passwordHash: string
): Promise<boolean> {
	return bcrypt.compare(password, passwordHash)
}
