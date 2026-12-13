import { describe, expect, it, render } from 'nitro-ui-harness'
import { View, type TextInputRef } from 'nitro-ui-renderer'
import Input from '../../../../Global/utils/Input'

type Measured = { getFrame: () => { x: number; width: number } }

const CONTAINER_WIDTH = 320
const LONG_TEXT = 'a'.repeat(72)

async function measure(value: string) {
	const nodes: Record<string, Measured | undefined> = {}
	const track = (name: string) => (node: unknown) => {
		nodes[name] = (node as Measured | null) ?? undefined
	}
	await render(
		<View
			ref={track('container')}
			layout={{ width: CONTAINER_WIDTH, flexDirection: 'column', alignItems: 'stretch' }}>
			<Input
				ref={track('field') as (node: TextInputRef | null) => void}
				value={value}
				onChangeText={() => {}}
				prependElement={<View ref={track('prepend')} layout={{ width: 24, height: 24 }} />}
				appendElement={<View ref={track('append')} layout={{ width: 24, height: 24 }} />}
			/>
		</View>,
	)
	return {
		container: nodes.container!.getFrame(),
		field: nodes.field!.getFrame(),
		prepend: nodes.prepend!.getFrame(),
		append: nodes.append!.getFrame(),
	}
}

describe('Input with long text', () => {
	it('keeps the field right edge where it is with short text', async () => {
		const short = await measure('demo')
		const long = await measure(LONG_TEXT)
		expect(long.field.x + long.field.width).toBeCloseTo(short.field.x + short.field.width, 1)
	})

	it('keeps the field and the append element inside the container', async () => {
		const { container, field, append } = await measure(LONG_TEXT)
		expect(field.x).toBeGreaterThanOrEqual(0)
		expect(field.x + field.width).toBeLessThanOrEqual(container.width)
		expect(container.width).toBe(CONTAINER_WIDTH)
		expect(append.width).toBeGreaterThan(0)
	})
})
