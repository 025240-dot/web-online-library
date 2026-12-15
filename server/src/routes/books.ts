import { Router } from 'express'
import { authenticate, requireAdmin, requireCsrf } from '../auth/middleware.js'
import { bookController } from '../controllers/bookController.js'
import {
	validateBook,
	validateId,
	validateListQuery
} from '../middleware/validate.js'

export const booksRouter = Router()

booksRouter.get('/', validateListQuery, bookController.list)
booksRouter.get('/:id', validateId, bookController.get)

booksRouter.post(
	'/',
	authenticate,
	requireAdmin,
	requireCsrf,
	validateBook,
	bookController.create
)
booksRouter.put(
	'/:id',
	authenticate,
	requireAdmin,
	requireCsrf,
	validateId,
	validateBook,
	bookController.update
)
booksRouter.delete(
	'/:id',
	authenticate,
	requireAdmin,
	requireCsrf,
	validateId,
	bookController.remove
)
