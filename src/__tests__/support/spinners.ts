import 'app-spinner'
import { beforeEach } from 'nitro-ui-harness'
import { registerView } from 'nitro-ui-renderer'
import { Spinner } from '../../../Modules/Spinner/src/Spinner.nitro'

let created: Spinner[] = []

registerView('AppSpinner', () => {
	const spinner = new Spinner()
	created.push(spinner)
	return spinner
})

beforeEach(() => {
	created = []
})

/** The native spinners created in the current test, oldest first. */
export function createdSpinners(): readonly Spinner[] {
	return created
}
