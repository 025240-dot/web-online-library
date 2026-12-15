import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { config } from './config/index.js'
import { ApiError } from './errors.js'
import { errorHandler, routeNotFound } from './middleware/errorHandler.js'
import { logger } from './middleware/logger.js'
import { booksRouter } from './routes/books.js'

export const app = express()

app.use(logger)
app.use(cors({ origin: config.corsOrigins }))
app.use(
	rateLimit({
		windowMs: 15 * 60 * 1000,
		limit: config.rateLimit,
		handler: (_req, _res, next) =>
			next(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many requests'))
	})
)
app.use(express.json())

app.use('/api/v1/books', booksRouter)

app.use(routeNotFound)
app.use(errorHandler)
