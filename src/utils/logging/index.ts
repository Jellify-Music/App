import LoggingContext from './enums'

export { default as LoggingContext } from './enums'

export const captureError = (error: unknown, context: LoggingContext, message?: string) => {
	console.error(`Captured Error [${context}]:`, message ?? '', error)
}
