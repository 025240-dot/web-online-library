export type Role = 'admin' | 'reader'

export interface User {
	id: number
	name: string
	email: string
	role: Role
}

export interface UserRow extends User {
	password_hash: string
}
