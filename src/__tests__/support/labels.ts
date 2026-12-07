import { beforeEach } from 'nitro-ui-harness'
import { registerView } from 'nitro-ui-renderer'
import { Label } from 'nitro-ui-renderer/hybrids'

let created: Label[] = []

registerView('Text', () => {
	const label = new Label()
	created.push(label)
	return label
})

beforeEach(() => {
	created = []
})

/** The most recently created native Text showing this text in the current test. */
export function labelWithText(text: string): Label | undefined {
	return created.findLast((label) => label.text === text)
}
