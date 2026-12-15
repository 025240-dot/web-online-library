import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { config } from './config/index.js'
import { ApiError } from './errors.js'
import { errorHandler, routeNotFound } from './middleware/errorHandler.js'
import { logger } from './middleware/logger.js'
import { authRouter } from './routes/auth.js'
import { booksRouter } from './routes/books.js'

export const app = express()

// Vercel and other reverse proxies terminate TLS; rate limiting needs the real IP.
app.set('trust proxy', 1)
app.disable('x-powered-by')

app.use(
	helmet({
		// The API is called from GitHub Pages, so its JSON responses may be read
		// cross-origin, but they must not be framed.
		crossOriginResourcePolicy: { policy: 'cross-origin' },
		frameguard: { action: 'deny' }
	})
)
app.use(logger)
app.use(cors({ origin: config.corsOrigins, credentials: true }))
app.use(
	rateLimit({
		windowMs: 15 * 60 * 1000,
		limit: config.rateLimit,
		standardHeaders: true,
		legacyHeaders: false,
		handler: (_req, _res, next) =>
			next(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many requests'))
	})
)
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())

app.use('/api/v1/auth', authRouter)
app.use('/api/v1/books', booksRouter)
app.get('/api/v1/health', (_req, res) => {
	res.json({ status: 'ok' })
})

app.use(routeNotFound)
app.use(errorHandler)
