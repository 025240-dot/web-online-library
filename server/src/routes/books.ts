import { Router } from 'express'
import { bookController } from '../controllers/bookController.js'
import {
	validateBook,
	validateId,
	validateListQuery
} from '../middleware/validate.js'

export const booksRouter = Router()

booksRouter.get('/', validateListQuery, bookController.list)
booksRouter.post('/', validateBook, bookController.create)
booksRouter.get('/:id', validateId, bookController.get)
booksRouter.put('/:id', validateId, validateBook, bookController.update)
booksRouter.delete('/:id', validateId, bookController.remove)
