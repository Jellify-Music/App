import { useEffect, useState } from 'react'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { Application, View, type ViewRef } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import RadioGroup, { useRadioGroup } from '../../../Global/components/radio-group'
import Slider from '../../../Global/components/slider'
import { RadioGroupItemWithLabel } from '../../../Global/utils/radio-group-item-with-label'
import { SwitchWithLabel } from '../../../Global/utils/switch-with-label'
import { recordViewRefs } from '../../../../__tests__/support/view-refs'
import { ResizableWindow, resizeWindow } from '../../../../__tests__/support/window-resize'

async function frameOf(element: React.ReactNode, width?: number) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={{ alignSelf: 'flex-start', width }}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	return view!.getFrame()
}

describe('SwitchWithLabel', () => {
	for (const [size, height] of [
		['1', 20],
		['2', 24],
		['5', 36],
		['10', 56],
	] as const) {
		it(`draws a ${height}px track 1.8 times as wide at size ${size}`, async () => {
			const frame = await frameOf(
				<SwitchWithLabel size={size} checked={false} onCheckedChange={() => {}} />,
			)
			expect(frame.height).toBeCloseTo(height, 0)
			expect(frame.width).toBeCloseTo(height * 1.8, 0)
		})
	}

	it('adds the label to the row only when it is not empty', async () => {
		const bare = await frameOf(
			<SwitchWithLabel size='2' checked label='' onCheckedChange={() => {}} />,
		)
		const labelled = await frameOf(
			<SwitchWithLabel size='2' checked label='Enabled' onCheckedChange={() => {}} />,
		)
		expect(bare.width).toBeCloseTo(43.2, 0)
		expect(labelled.width).toBeGreaterThan(bare.width + 13)
	})
})

describe('RadioGroupItemWithLabel', () => {
	for (const [size, diameter, rowHeight] of [
		['3', 18, 28.33],
		['4', 22, 30.33],
	] as const) {
		it(`sizes the radio circle at ${diameter}px and the row at ${rowHeight}px for size ${size}`, async () => {
			let circle: ViewRef | null = null
			const frame = await frameOf(
				<RadioGroup value='a'>
					<RadioGroupItemWithLabel
						size={size}
						value='a'
						label='Original Quality'
						circleRef={(node) => {
							circle = node
						}}
					/>
				</RadioGroup>,
			)
			expect(circle!.getFrame().width).toBeCloseTo(diameter, 0)
			expect(circle!.getFrame().height).toBeCloseTo(diameter, 0)
			expect(frame.height).toBeCloseTo(rowHeight, 0)
		})
	}

	it('keeps groups with the same values independent', async () => {
		const seen: Record<string, string | undefined> = {}
		function Probe({ id }: { id: string }) {
			const group = useRadioGroup()
			useEffect(() => {
				seen[id] = group.value
			})
			return null
		}
		await render(
			<ThemeProvider>
				<RadioGroup value='x'>
					<Probe id='first' />
				</RadioGroup>
				<RadioGroup value='y'>
					<Probe id='second' />
				</RadioGroup>
			</ThemeProvider>,
		)
		await waitFor(() => expect(seen).toEqual({ first: 'x', second: 'y' }))
	})

	it('reports the selected value through the group', async () => {
		const onValueChange = fn()
		function Select() {
			const group = useRadioGroup()
			useEffect(() => group.onValueChange?.('b'), [group])
			return null
		}
		await render(
			<ThemeProvider>
				<RadioGroup value='a' onValueChange={onValueChange}>
					<Select />
				</RadioGroup>
			</ThemeProvider>,
		)
		await waitFor(() => expect(onValueChange).toHaveBeenCalledWith('b'))
	})
})

describe('Slider', () => {
	function Harness({ value }: { value: number }) {
		const [current, setCurrent] = useState(value)
		return (
			<Slider
				value={current}
				onValueChange={setCurrent}
				maxValue={10}
				step={1}
				thumbWidth={8}
				trackHeight={7}
				color='#887BFF'
				backgroundColor='#77748E'
				thumbShadowColor='black'
			/>
		)
	}

	it('occupies twice the track height in the layout', async () => {
		const frame = await frameOf(<Harness value={3} />, 240)
		expect(frame.height).toBeCloseTo(14, 0)
		expect(frame.width).toBeCloseTo(240, 0)
	})

	it('gives the thumb the shadow of a React Native shadowRadius of half its width on iOS', async () => {
		const shadows: unknown[] = []
		const thumbs = recordViewRefs((props) => {
			const layout = props.layout as { width?: unknown; height?: unknown } | undefined
			const isThumb = layout?.width === 8 && layout.height === 8
			if (isThumb) shadows.push((props.style as { boxShadow?: unknown }).boxShadow)
			return isThumb
		})
		try {
			await render(
				<ThemeProvider>
					<Harness value={5} />
				</ThemeProvider>,
			)
			await waitFor(() => expect(shadows.length).toBeGreaterThan(0))
			const shadow = shadows[shadows.length - 1] as
				{ offsetX: number; offsetY: number; blurRadius: number }[] | undefined
			if (Platform.OS === 'ios' && Application.supportsShadows) {
				expect(shadow?.[0]?.offsetY).toBe(4)
				expect(shadow?.[0]?.blurRadius).toBe(8)
			} else {
				expect(shadow).toBeUndefined()
			}
		} finally {
			thumbs.stop()
		}
	})

	it('keeps the thumb at its value when the window resizes', async () => {
		const thumbs = recordViewRefs(
			({ layout }) =>
				(layout as { width?: unknown } | undefined)?.width === 8 &&
				(layout as { height?: unknown }).height === 8,
		)
		try {
			await render(
				<ThemeProvider>
					<ResizableWindow size={{ width: 240, height: 100 }}>
						<Harness value={5} />
					</ResizableWindow>
				</ThemeProvider>,
			)
			const thumb = () => thumbs.views[0]!
			await waitFor(() => expect(thumb().translation.x).toBeCloseTo((240 - 8) / 2, 0))
			resizeWindow({ width: 480, height: 100 })
			await waitFor(() => expect(thumb().translation.x).toBeCloseTo((480 - 8) / 2, 0))
		} finally {
			thumbs.stop()
		}
	})
})
