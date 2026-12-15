import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { authenticate, requireCsrf } from '../auth/middleware.js'
import { config } from '../config/index.js'
import { authController } from '../controllers/authController.js'
import { ApiError } from '../errors.js'
import { validateLogin } from '../middleware/validate.js'

export const authRouter = Router()

const loginLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: config.loginRateLimit,
	standardHeaders: true,
	legacyHeaders: false,
	skipSuccessfulRequests: true,
	handler: (_req, _res, next) =>
		next(
			new ApiError(
				429,
				'TOO_MANY_REQUESTS',
				'Too many login attempts, try again later'
			)
		)
})

authRouter.post('/login', loginLimiter, validateLogin, authController.login)
authRouter.get('/me', authenticate, authController.me)
authRouter.post('/logout', authenticate, requireCsrf, authController.logout)
