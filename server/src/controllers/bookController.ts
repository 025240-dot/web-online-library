import type { Request, Response } from 'express'
import { bookService } from '../services/bookService.js'
import type { ListQuery } from '../types/book.js'

export const bookController = {
	async list(_req: Request, res: Response) {
		res.json(await bookService.list(res.locals.query as ListQuery))
	},

	async get(req: Request, res: Response) {
		res.json(await bookService.get(Number(req.params.id)))
	},

	async create(req: Request, res: Response) {
		const book = await bookService.create(req.body)
		res.status(201).location(`${req.baseUrl}/${book.id}`).json(book)
	},

	async update(req: Request, res: Response) {
		const book = await bookService.update(Number(req.params.id), req.body)
		res.json(book)
	},

	async remove(req: Request, res: Response) {
		await bookService.remove(Number(req.params.id))
		res.status(204).end()
	}
}
