import 'unistyles'
import { beforeEach } from 'nitro-ui-harness'
import { registerView } from 'nitro-ui-renderer'
import { Label } from 'nitro-ui-renderer/hybrids'

let created: Label[] = []

registerView('Text', () => {
	const label = new Label()
	created.push(label)
	return label
})

/** Unistyles' Text, which the bundler plugin compiles `Text` from `unistyles` to. */
registerView(
	'UnistylesText' as 'Text',
	((props: { iosRenderer?: 'core-text' }) => {
		const label = new Label(props.iosRenderer)
		created.push(label)
		return label
	}) as unknown as () => Label,
)

beforeEach(() => {
	created = []
})

/** The most recently created native Text showing this text in the current test. */
export function labelWithText(text: string): Label | undefined {
	return created.findLast((label) => label.text === text)
}
