// Returns an element of the expected type or fails with a clear message
export function getElement<T extends Element>(
	selector: string,
	type: new () => T
): T {
	const element = document.querySelector(selector)
	if (!(element instanceof type)) {
		throw new Error(`Element "${selector}" was not found`)
	}
	return element
}
