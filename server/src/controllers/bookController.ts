import type { Request, Response } from 'express'
import { bookService } from '../services/bookService.js'
import type { ListQuery } from '../types/book.js'

export const bookController = {
	list(_req: Request, res: Response) {
		res.json(bookService.list(res.locals.query as ListQuery))
	},

	get(req: Request, res: Response) {
		res.json(bookService.get(Number(req.params.id)))
	},

	create(req: Request, res: Response) {
		const book = bookService.create(req.body)
		res.status(201).location(`${req.baseUrl}/${book.id}`).json(book)
	},

	update(req: Request, res: Response) {
		res.json(bookService.update(Number(req.params.id), req.body))
	},

	remove(req: Request, res: Response) {
		bookService.remove(Number(req.params.id))
		res.status(204).end()
	}
}
