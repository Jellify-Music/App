import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { displayScale } from '../../../../__tests__/support/row-height'
import { deviceServer } from '../../../../__tests__/support/device-server'

const RED = '#ff0000'
const BLUE = '#0000ff'

type Box = { background?: string; radius?: number; border?: number }

function isColor(hex: string | undefined, expected: string) {
	if (hex === undefined) return false
	const value = parseInt(hex.slice(1), 16)
	const r = value >> 16
	const g = (value >> 8) & 255
	const b = value & 255
	if (expected === RED) return r > g + 30 && r > b + 30
	if (expected === BLUE) return b > r + 30 && b > g + 30
	return Math.abs(r - b) < 30 && Math.abs(r - g) < 30
}

async function pixel(x: number, y: number) {
	const response = await deviceServer(`/screen-column/${x}/${y}/${y}`)
	expect(response.ok).toBe(true)
	return ((await response.json()) as string[])[0]
}

let view: ViewRef | null = null

const SIZE = 100

const box = ({ background, radius, border }: Box) => (
	<View layout={{ flex: 1, padding: 40, alignItems: 'flex-start' }}>
		<View
			ref={(node) => {
				view = node
			}}
			layout={{ width: SIZE, height: SIZE, borderWidth: border ?? 0 }}
			style={{ cornerRadius: radius ?? 0, background, borderColor: RED }}
		/>
	</View>
)

async function eventually(read: () => Promise<boolean>, expected = true) {
	await waitFor(async () => expect(await read()).toBe(expected), { timeout: 5000 })
}

async function frame() {
	await waitFor(() => expect(view!.getFrameInWindow().width).toBeGreaterThan(0))
	const { x, y, width, height } = view!.getFrameInWindow()
	return {
		x: Math.round(x * displayScale),
		y: Math.round(y * displayScale),
		width: Math.round(width * displayScale),
		height: Math.round(height * displayScale),
	}
}

async function center() {
	const at = await frame()
	return pixel(at.x + Math.round(at.width / 2), at.y + Math.round(at.height / 2))
}

async function corner() {
	const at = await frame()
	return pixel(at.x + 3, at.y + 3)
}

describe('views that gain a background after mounting plain on Android', () => {
	it('paints a color set after mounting without one, then clears it', async () => {
		const result = await render(box({}))
		await eventually(async () => isColor(await center(), BLUE), false)

		await result.rerender(box({ background: BLUE }))
		await eventually(async () => isColor(await center(), BLUE), true)

		await result.rerender(box({}))
		await eventually(async () => isColor(await center(), BLUE), false)

		await result.rerender(box({ background: BLUE }))
		await eventually(async () => isColor(await center(), BLUE), true)
	}, 120000)

	it('rounds the corners of a view that got its radius before its color', async () => {
		const result = await render(box({ radius: 30 }))
		await eventually(async () => isColor(await center(), BLUE), false)

		await result.rerender(box({ radius: 30, background: BLUE }))
		await eventually(async () => isColor(await center(), BLUE), true)
		expect(isColor(await corner(), BLUE)).toBe(false)

		await result.rerender(box({ radius: 0, background: BLUE }))
		await eventually(async () => isColor(await corner(), BLUE), true)
	}, 120000)

	it('draws a border added to a view that mounted without any background', async () => {
		const result = await render(box({}))
		await result.rerender(box({ border: 8 }))
		const at = await frame()
		const edge = () => pixel(at.x + 3, at.y + Math.round(at.height / 2))
		await eventually(async () => isColor(await edge(), RED))
		expect(isColor(await center(), RED)).toBe(false)

		await result.rerender(box({ border: 0 }))
		await eventually(async () => isColor(await edge(), RED), false)
	}, 120000)
})
