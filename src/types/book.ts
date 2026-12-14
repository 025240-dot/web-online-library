export const GENRE_LABELS = {
	novel: 'Novel',
	poetry: 'Poetry',
	'science-fiction': 'Science fiction',
	'non-fiction': 'Non-fiction'
} as const

export type Genre = keyof typeof GENRE_LABELS

export interface Book {
	id: number
	title: string
	author: string
	year: number
	genre: Genre
	description: string
	cover: string | null
	coverAlt: string
	url: string
}
