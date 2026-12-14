import { useState, type FormEvent, type ChangeEvent } from 'react'
import { GENRE_LABELS, type Genre } from '../types/book'

interface FormValues {
	title: string
	author: string
	year: string
	genre: Genre | ''
	description: string
}

interface FormErrors {
	title?: string
	author?: string
	year?: string
	genre?: string
	description?: string
}

const initialValues: FormValues = {
	title: '',
	author: '',
	year: '',
	genre: '',
	description: ''
}

function validate(values: FormValues): FormErrors {
	const errors: FormErrors = {}
	if (!values.title.trim()) errors.title = 'Title is required'
	if (!values.author.trim()) errors.author = 'Author is required'
	const yearNum = Number(values.year)
	if (
		!values.year ||
		Number.isNaN(yearNum) ||
		yearNum < 1000 ||
		yearNum > new Date().getFullYear()
	) {
		errors.year = 'Enter a valid year'
	}
	if (!values.genre) errors.genre = 'Choose a genre'
	if (!values.description.trim()) errors.description = 'Description is required'
	return errors
}

interface BookFormProps {
	onSubmit?: (values: FormValues) => void
}

export function BookForm({ onSubmit }: BookFormProps) {
	const [values, setValues] = useState<FormValues>(initialValues)
	const [errors, setErrors] = useState<FormErrors>({})
	const [submitted, setSubmitted] = useState(false)

	const handleChange = (
		e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
	) => {
		const { name, value } = e.target
		setValues(prev => ({ ...prev, [name]: value }))
	}

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault()
		const nextErrors = validate(values)
		setErrors(nextErrors)
		if (Object.keys(nextErrors).length === 0) {
			setSubmitted(true)
			onSubmit?.(values)
			setValues(initialValues)
		}
	}

	return (
		<form
			className="book-form"
			onSubmit={handleSubmit}
			noValidate
		>
			{submitted && (
				<p
					role="status"
					className="form-success"
				>
					Book added successfully (client-side only for now).
				</p>
			)}

			<label>
				Title
				<input
					name="title"
					value={values.title}
					onChange={handleChange}
					aria-invalid={Boolean(errors.title)}
					aria-describedby={errors.title ? 'error-title' : undefined}
				/>
				{errors.title && (
					<span
						id="error-title"
						className="field-error"
						role="alert"
					>
						{errors.title}
					</span>
				)}
			</label>

			<label>
				Author
				<input
					name="author"
					value={values.author}
					onChange={handleChange}
					aria-invalid={Boolean(errors.author)}
				/>
				{errors.author && (
					<span
						className="field-error"
						role="alert"
					>
						{errors.author}
					</span>
				)}
			</label>

			<label>
				Year
				<input
					name="year"
					type="number"
					value={values.year}
					onChange={handleChange}
					aria-invalid={Boolean(errors.year)}
				/>
				{errors.year && (
					<span
						className="field-error"
						role="alert"
					>
						{errors.year}
					</span>
				)}
			</label>

			<label>
				Genre
				<select
					name="genre"
					value={values.genre}
					onChange={handleChange}
					aria-invalid={Boolean(errors.genre)}
				>
					<option value="">Select genre</option>
					{(Object.keys(GENRE_LABELS) as Genre[]).map(g => (
						<option
							key={g}
							value={g}
						>
							{GENRE_LABELS[g]}
						</option>
					))}
				</select>
				{errors.genre && (
					<span
						className="field-error"
						role="alert"
					>
						{errors.genre}
					</span>
				)}
			</label>

			<label>
				Description
				<textarea
					name="description"
					value={values.description}
					onChange={handleChange}
					rows={4}
					aria-invalid={Boolean(errors.description)}
				/>
				{errors.description && (
					<span
						className="field-error"
						role="alert"
					>
						{errors.description}
					</span>
				)}
			</label>

			<button type="submit">Add book</button>
		</form>
	)
}
