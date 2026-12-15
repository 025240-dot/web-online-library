export const GENRES = [
	'novel',
	'poetry',
	'science-fiction',
	'non-fiction'
] as const

export type Genre = (typeof GENRES)[number]

export interface Book {
	id: number
	title: string
	author: string
	year: number
	genres: Genre[]
	description: string
	cover: string | null
	coverAlt: string
	url: string
}

export type BookInput = Omit<Book, 'id'>

export const SORT_FIELDS = ['id', 'title', 'author', 'year'] as const

export interface ListQuery {
	page: number
	limit: number
	search: string
	genre: Genre | undefined
	sort: (typeof SORT_FIELDS)[number]
	order: 'asc' | 'desc'
}
