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

function boolean(name: string, fallback: boolean): boolean {
	const value = process.env[name]
	if (value === undefined) {
		return fallback
	}
	if (value !== 'true' && value !== 'false') {
		throw new Error(`Environment variable ${name} must be true or false`)
	}
	return value === 'true'
}

const nodeEnv = process.env.NODE_ENV ?? 'development'
const isProduction = nodeEnv === 'production'

const corsOrigins = required('CORS_ORIGIN')
	.split(',')
	.map(origin => origin.trim())
	.filter(Boolean)

if (corsOrigins.includes('*')) {
	throw new Error('CORS_ORIGIN must list concrete origins, not *')
}

export const config = {
	nodeEnv,
	isProduction,
	port: positiveInteger('PORT', 3000),
	corsOrigins,
	rateLimit: positiveInteger('RATE_LIMIT', 300),
	loginRateLimit: positiveInteger('LOGIN_RATE_LIMIT', 10),
	sessionTtlDays: positiveInteger('SESSION_TTL_DAYS', 7),
	// Cross-site cookies (GitHub Pages client, Vercel API) require Secure.
	cookieSecure: boolean('COOKIE_SECURE', isProduction),
	cookieSameSite: isProduction ? ('none' as const) : ('lax' as const),
	cookieName: 'library_session'
}
