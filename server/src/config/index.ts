import 'dotenv/config'

function required(name: string): string {
	const value = process.env[name]
	if (!value) {
		throw new Error(`Environment variable ${name} is not set`)
	}
	return value
}

function positiveInteger(name: string, fallback: number): number {
	const value = Number(process.env[name] ?? fallback)
	if (!Number.isInteger(value) || value <= 0) {
		throw new Error(`Environment variable ${name} must be a positive integer`)
	}
	return value
}

export const config = {
	port: positiveInteger('PORT', 3000),
	corsOrigins: required('CORS_ORIGIN')
		.split(',')
		.map(origin => origin.trim()),
	rateLimit: positiveInteger('RATE_LIMIT', 300)
}
