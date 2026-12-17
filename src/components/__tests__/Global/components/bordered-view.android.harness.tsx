import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { displayScale } from '../../../../__tests__/support/row-height'
import { deviceServer } from '../../../../__tests__/support/device-server'

const RED = '#ff0000'
const BLUE = '#0000ff'
const WHITE = '#ffffff'

type Box = { size: number; radius: number; border: number }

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

async function column(x: number, top: number, bottom: number) {
	const response = await deviceServer(`/screen-column/${x}/${top}/${bottom}`)
	expect(response.ok).toBe(true)
	return (await response.json()) as string[]
}

let view: ViewRef | null = null

const box = ({ size, radius, border }: Box) => (
	<View layout={{ flex: 1, padding: 40, alignItems: 'flex-start' }}>
		<View
			ref={(node) => {
				view = node
			}}
			layout={{ width: size, height: size, borderWidth: border }}
			style={{ cornerRadius: radius, background: BLUE, borderColor: RED } as never}
		/>
	</View>
)

const settle = () => new Promise((resolve) => setTimeout(resolve, 600))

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

describe('bordered rounded views on Android', () => {
	it('draws the border and fill again after the border, size and radius change', async () => {
		const result = await render(box({ size: 100, radius: 24, border: 4 }))
		await settle()
		let at = await frame()
		const middle = at.x + Math.round(at.width / 2)
		let rows = await column(middle, at.y, at.y + Math.round(30 * displayScale))
		expect(isColor(rows[1], RED)).toBe(true)
		expect(isColor(rows[Math.round(4 * displayScale) + 3], BLUE)).toBe(true)
		expect(isColor(rows[Math.round(8 * displayScale)], BLUE)).toBe(true)

		await result.rerender(box({ size: 100, radius: 24, border: 10 }))
		await settle()
		at = await frame()
		rows = await column(
			at.x + Math.round(at.width / 2),
			at.y,
			at.y + Math.round(30 * displayScale),
		)
		expect(isColor(rows[Math.round(8 * displayScale)], RED)).toBe(true)
		expect(isColor(rows[Math.round(10 * displayScale) + 3], BLUE)).toBe(true)

		await result.rerender(box({ size: 60, radius: 24, border: 10 }))
		await settle()
		at = await frame()
		rows = await column(
			at.x + Math.round(at.width / 2),
			at.y + at.height - Math.round(14 * displayScale),
			at.y + at.height + 6,
		)
		expect(isColor(rows[Math.round(14 * displayScale) - 3], RED)).toBe(true)
		expect(isColor(rows[Math.round(14 * displayScale) + 4], WHITE)).toBe(true)
		expect(
			isColor(rows[Math.round(14 * displayScale) - Math.round(14 * displayScale)], BLUE),
		).toBe(true)

		await result.rerender(box({ size: 60, radius: 0, border: 10 }))
		await settle()
		at = await frame()
		const corner = await column(at.x + 3, at.y + 3, at.y + 3)
		expect(isColor(corner[0], RED)).toBe(true)

		await result.rerender(box({ size: 60, radius: 24, border: 10 }))
		await settle()
		at = await frame()
		const rounded = await column(at.x + 3, at.y + 3, at.y + 3)
		expect(isColor(rounded[0], WHITE)).toBe(true)
	}, 120000)
})
