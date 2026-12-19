import { beforeEach } from 'nitro-ui-harness'
import { Application, registerView, type TextInputRef } from 'nitro-ui-renderer'

let created: TextInputRef[] = []

registerView('TextInput', (props) => {
	const input = Application.createTextInput(props.multiline)
	input.setText(props.initialText)
	created.push(input)
	return input
})

beforeEach(() => {
	created = []
})

/** The most recently created native TextInput with this testID in the current test. */
export function textInputByTestID(testID: string): TextInputRef | undefined {
	return created.findLast((input) => input.testID === testID)
}

/** The most recently created native TextInput in the current test. */
export function lastTextInput(): TextInputRef | undefined {
	return created.at(-1)
}
