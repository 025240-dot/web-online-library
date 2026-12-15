export interface FieldError {
	field: string
	message: string
}

export class ApiError extends Error {
	readonly status: number
	readonly code: string
	readonly fields: FieldError[]

	constructor(
		status: number,
		code: string,
		message: string,
		fields: FieldError[] = []
	) {
		super(message)
		this.status = status
		this.code = code
		this.fields = fields
	}
}
