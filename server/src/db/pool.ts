import 'dotenv/config'
import { Pool } from 'pg'

function positiveInteger(name: string, fallback: number): number {
	const value = Number(process.env[name] ?? fallback)
	if (!Number.isInteger(value) || value <= 0) {
		throw new Error(`Environment variable ${name} must be a positive integer`)
	}
	return value
}

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
	throw new Error('Environment variable DATABASE_URL is not set')
}

// Managed providers such as Neon require TLS; the local Docker database does not.
const ssl =
	process.env.DATABASE_SSL === 'true'
		? { rejectUnauthorized: false }
		: undefined

export const pool = new Pool({
	connectionString,
	ssl,
	max: positiveInteger('DB_POOL_MAX', 10),
	idleTimeoutMillis: 30_000,
	connectionTimeoutMillis: 5_000
})

pool.on('error', error => {
	console.error('Unexpected error on an idle database client', error)
})
