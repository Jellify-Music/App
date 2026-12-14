import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { MaskedView, View, type ViewRef } from 'nitro-ui-renderer'
import { displayScale } from '../../../../__tests__/support/row-height'
import { deviceServer } from '../../../../__tests__/support/device-server'

const RED = '#ff0000'
const SIZE = 100

function channels(hex: string) {
	const value = parseInt(hex.slice(1), 16)
	return { r: value >> 16, g: (value >> 8) & 255, b: value & 255 }
}

const isRed = (hex: string) => {
	const { r, g, b } = channels(hex)
	return r > g + 60 && r > b + 60
}

async function pixel(x: number, y: number) {
	const response = await deviceServer(`/screen-column/${x}/${y}/${y}`)
	expect(response.ok).toBe(true)
	return ((await response.json()) as string[])[0]
}

let target: ViewRef | null = null

async function frame() {
	await waitFor(() => expect(target!.getFrameInWindow().width).toBeGreaterThan(0))
	const { x, y, width, height } = target!.getFrameInWindow()
	return {
		x: Math.round(x * displayScale),
		y: Math.round(y * displayScale),
		width: Math.round(width * displayScale),
		height: Math.round(height * displayScale),
	}
}

const root = (child: React.ReactNode) => (
	<View
		layout={{ flex: 1, padding: 60, alignItems: 'flex-start' }}
		style={{ background: '#ffffff' }}>
		{child}
	</View>
)

const shadowed = (size: { width: number; height: number }) => (
	<View
		ref={(node) => {
			target = node
		}}
		layout={size}
		style={{
			boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 10, color: '#000000' }],
		}}
	/>
)

const sum = (hex: string) => {
	const { r, g, b } = channels(hex)
	return r + g + b
}

async function expectShadowBelowBottomEdge() {
	const at = await frame()
	const column = at.x + Math.round(at.width / 2)
	const near = at.y + at.height + Math.round(3 * displayScale)
	const far = at.y + at.height + Math.round(80 * displayScale)
	await waitFor(
		async () =>
			expect(sum(await pixel(column, near)) + 60).toBeLessThan(sum(await pixel(column, far))),
		{ timeout: 5000 },
	)
}

describe('views drawn only through draw() on Android', () => {
	it('casts the shadow of a view that has no background', async () => {
		await render(
			root(
				<View
					ref={(node) => {
						target = node
					}}
					layout={{ width: SIZE, height: SIZE }}
					style={{
						boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 10, color: '#000000' }],
					}}
				/>,
			),
		)
		const at = await frame()
		const column = at.x + Math.round(at.width / 2)
		const near = at.y + at.height + Math.round(3 * displayScale)
		const far = at.y + at.height + Math.round(80 * displayScale)
		const sum = (hex: string) => {
			const { r, g, b } = channels(hex)
			return r + g + b
		}
		await waitFor(
			async () =>
				expect(sum(await pixel(column, near)) + 60).toBeLessThan(
					sum(await pixel(column, far)),
				),
			{ timeout: 5000 },
		)
	}, 60000)

	it('masks the content of a masked view that has no background', async () => {
		await render(
			root(
				<MaskedView
					layout={{ width: SIZE, height: SIZE }}
					maskElement={
						<View
							layout={{ width: SIZE / 2, height: SIZE }}
							style={{ background: '#000000' }}
						/>
					}>
					<View
						ref={(node) => {
							target = node
						}}
						layout={{ width: SIZE, height: SIZE }}
						style={{ background: RED }}
					/>
				</MaskedView>,
			),
		)
		const at = await frame()
		const middle = at.y + Math.round(at.height / 2)
		await waitFor(async () => expect(isRed(await pixel(at.x + 10, middle))).toBe(true), {
			timeout: 5000,
		})
		expect(isRed(await pixel(at.x + at.width - 10, middle))).toBe(false)
	}, 60000)

	it('casts the shadow of a view too large for a single mask', async () => {
		await render(root(shadowed({ width: 200, height: 300 })))
		await expectShadowBelowBottomEdge()
	}, 60000)

	it('moves the shadow with a view that grows', async () => {
		const { rerender } = await render(root(shadowed({ width: SIZE, height: SIZE })))
		await expectShadowBelowBottomEdge()
		const before = await frame()
		await rerender(root(shadowed({ width: 140, height: 140 })))
		await waitFor(async () => expect((await frame()).height).toBeGreaterThan(before.height))
		await expectShadowBelowBottomEdge()
	}, 60000)
})
