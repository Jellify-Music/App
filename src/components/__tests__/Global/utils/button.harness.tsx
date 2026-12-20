import type { ComponentProps } from 'react'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import {
	GestureRecognizerState,
	processColor,
	View,
	type ViewRef,
	type ViewSpec,
} from 'nitro-ui-renderer'
import { SPINNER_DIAMETER } from 'app-spinner'
import { isLiquidGlassSupported } from 'nitro-ui-glass'
import Button from '../../../Global/utils/button'
import Icon from '../../../Global/components/icon'
import Spinner from '../../../Global/components/spinner'
import { createdSpinners } from '../../../../__tests__/support/spinners'
import { getFontSize } from '../../../../theme/helpers'
import { resolveGlyph } from '../../../../theme/icon-glyph'
import { labelWithText } from '../../../../__tests__/support/labels'
import { ThemeProvider, useTheme } from '../../../../theme/ThemeProvider'
import type { ThemeValues } from '../../../../theme/resolve'
import { usePressable } from '../../../../theme/pressable'
import {
	propsOfType,
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
} from '../../../../__tests__/support/press'

let probed: ThemeValues | undefined

function ThemeProbe() {
	probed = useTheme()
	return null
}

async function frameOf(element: React.ReactNode) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={{ alignSelf: 'flex-start' }}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
	return view!.getFrame()
}

async function renderButton(props: ComponentProps<typeof Button>) {
	const leaf: { view?: ViewSpec } = {}
	await render(
		<ThemeProvider>
			<View layout={{ alignSelf: 'flex-start' }}>
				<Button {...props}>
					<View
						ref={(node) => {
							if (node) leaf.view = node
						}}
						layout={{ width: 1, height: 1 }}
					/>
				</Button>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(leaf.view!.parent!.getFrame().width).toBeGreaterThan(0))
	return leaf.view!.parent!
}

async function renderLabelledButton(element: React.ReactNode) {
	await render(
		<ThemeProvider>
			<View layout={{ alignSelf: 'flex-start' }}>{element}</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(viewOfTestID('labelled')).toBeDefined())
	return viewOfTestID('labelled')!
}

describe('Button accessibility', () => {
	it('is an accessible button labelled with its text', async () => {
		recordPresses()
		const view = await renderLabelledButton(<Button testID='labelled'>Connect</Button>)
		expect(view.accessible).toBe(true)
		expect(view.accessibilityRole).toBe('button')
		await waitFor(() => expect(view.accessibilityLabel).toBe('Connect'))
		stopRecordingPresses()
	})

	it('joins the text of its children in order', async () => {
		recordPresses()
		const view = await renderLabelledButton(
			<Button testID='labelled' icon={<Icon name='plus' />}>
				Use Quick Connect
			</Button>,
		)
		await waitFor(() =>
			expect(view.accessibilityLabel).toBe(`${resolveGlyph('plus')}, Use Quick Connect`),
		)
		stopRecordingPresses()
	})

	it('prefers an explicit label', async () => {
		recordPresses()
		const view = await renderLabelledButton(
			<Button testID='labelled' accessibilityLabel='Sign in now'>
				Sign in
			</Button>,
		)
		expect(view.accessibilityLabel).toBe('Sign in now')
		stopRecordingPresses()
	})
})

describe('Button', () => {
	for (const [size, diameter] of [
		[undefined, 38],
		['sm', 34],
		['md', 38],
		['lg', 42],
	] as const) {
		it(`renders a circular button at size ${size} with equal dimensions and a full radius`, async () => {
			const button = await renderButton({ circular: true, size })
			const frame = button.getFrame()

			expect(frame.width).toBeCloseTo(diameter, 0)
			expect(frame.height).toBeCloseTo(diameter, 0)
			expect(button.cornerRadius).toBeGreaterThanOrEqual(frame.width / 2)
		})
	}

	it('gives non-circular buttons fully rounded ends', async () => {
		const button = await renderButton({})
		expect(button.cornerRadius).toBeGreaterThanOrEqual(button.getFrame().height / 2)
	})

	it('gives glass buttons a radius of half their height, since glass draws nothing past it', async () => {
		if (!isLiquidGlassSupported) return

		for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as const) {
			const button = await renderButton({ size, backgroundColor: 'primary' })
			expect(button.cornerRadius).toBeLessThanOrEqual(button.getFrame().height / 2)
			expect(button.cornerRadius).toBeGreaterThanOrEqual(button.getFrame().height / 2 - 1)
		}
	})

	it('renders a non-circular button at the default height', async () => {
		const frame = await frameOf(<Button>Submit</Button>)
		expect(frame.height).toBeCloseTo(38, 0)
		expect(frame.width).toBeGreaterThan(38)
	})

	it('draws a themed background next to a transparent border like the sign in button', async () => {
		for (const backgroundColor of ['primary', 'neutral'] as const) {
			const button = await renderButton({ backgroundColor, borderColor: 'transparent' })
			const frame = button.getFrame()

			expect(frame.width).toBeGreaterThan(0)
			expect(frame.height).toBeCloseTo(38, 0)
			// With Liquid Glass the theme colour tints the glass in place of a background
			const fill = isLiquidGlassSupported
				? (button as unknown as { tintColor?: number }).tintColor
				: button.backgroundColor
			expect(fill).toBeDefined()
			expect(fill).not.toBe(0)
		}
	})

	it('draws interactive Liquid Glass where the device supports it', async () => {
		if (!isLiquidGlassSupported) return

		const plain = (await renderButton({})) as unknown as {
			interactive?: boolean
			tintColor?: number
		}
		const filled = (await renderButton({ backgroundColor: 'primary' })) as unknown as {
			interactive?: boolean
			tintColor?: number
		}

		expect(plain.interactive).toBe(true)
		expect(plain.tintColor).toBeUndefined()
		expect(filled.interactive).toBe(true)
		expect(filled.tintColor).toBeDefined()
	})

	it('keeps a raw background colour solid', async () => {
		const button = await renderButton({ backgroundColor: '#ff0000' })
		expect(button.backgroundColor).toBe(processColor('#ff0000'))
	})

	it('draws a one point transparent border on filled buttons', async () => {
		const button = await renderButton({ backgroundColor: 'primary' })
		expect(button.borderWidth).toBe(1)
		expect(button.borderColor ?? 0).toBe(0)
	})

	it('colours the border only for the outlined variant', async () => {
		const filled = await renderButton({})
		const outlined = await renderButton({ variant: 'outlined' })
		expect(filled.borderColor ?? 0).toBe(0)
		expect(outlined.borderWidth).toBe(1)
		expect(outlined.borderColor).toBeDefined()
		expect(outlined.borderColor).not.toBe(0)
	})

	it('takes borderWidth in points', async () => {
		const button = await renderButton({ borderWidth: 2, borderColor: 'primary' })
		expect(button.borderWidth).toBe(2)
		expect(button.borderColor).not.toBe(0)
	})

	it('keeps the box size when the border widens', async () => {
		const thin = await frameOf(<Button>Submit</Button>)
		const wide = await frameOf(<Button borderWidth={2}>Submit</Button>)
		expect(wide.height).toBeCloseTo(thin.height, 0)
	})

	it('widens the touch target by hitSlop on every side without moving or resizing the button', async () => {
		const plain = await renderButton({ circular: true, size: 'sm', onPress: () => {} })
		const plainFrame = plain.getFrameInWindow()
		const button = await renderButton({
			circular: true,
			size: 'sm',
			hitSlop: 10,
			onPress: () => {},
		})
		const frame = button.getFrameInWindow()
		const target = button.parent!.getFrameInWindow()

		expect(frame.width).toBeCloseTo(34, 0)
		expect(frame.height).toBeCloseTo(34, 0)
		expect(frame.x).toBeCloseTo(plainFrame.x, 0)
		expect(frame.y).toBeCloseTo(plainFrame.y, 0)
		expect(target.width).toBeCloseTo(54, 0)
		expect(target.height).toBeCloseTo(54, 0)
		expect(target.x).toBeCloseTo(frame.x - 10, 0)
		expect(target.y).toBeCloseTo(frame.y - 10, 0)
	})

	it('presses through the hitSlop target', async () => {
		const onPress = fn()
		recordPresses()
		await renderButton({ circular: true, size: 'sm', hitSlop: 10, onPress })
		const pressables = propsOfType(View).filter((props) => props.gestureRecognizers)
		stopRecordingPresses()

		expect(pressables).toHaveLength(1)
		expect(pressables[0].layout).toEqual({ margin: -10, padding: 10 })
		const [recognizer] = pressables[0].gestureRecognizers as {
			onLongPress: (r: { state: GestureRecognizerState }, view: unknown) => void
		}[]
		const view = {
			animateSpring: (_d: number, _r: number, changes: () => void) => {
				changes()
				return { startAnimation: () => {}, stopAnimation: () => {} }
			},
			setScale: () => {},
			opacity: 1,
		}
		recognizer.onLongPress({ state: GestureRecognizerState.Began }, view)
		recognizer.onLongPress({ state: GestureRecognizerState.Ended }, view)
		expect(onPress).toHaveBeenCalledTimes(1)
	})

	it('renders element children without wrapping them in text', async () => {
		const frame = await frameOf(
			<Button>
				<View layout={{ width: 100, height: 10 }} />
			</Button>,
		)
		expect(frame.width).toBeCloseTo(106, 0)
	})

	for (const [size, glyph] of [
		[undefined, 16],
		['xs', 12],
		['xl', 20],
	] as const) {
		it(`sizes an Icon without its own size to the ${size ?? 'default'} button's icon size`, async () => {
			await frameOf(<Button size={size} icon={<Icon name='refresh' />} />)
			await waitFor(() =>
				expect(labelWithText(resolveGlyph('refresh'))!.fontSize).toBe(glyph),
			)
		})
	}

	it("keeps an Icon's own size", async () => {
		await frameOf(<Button icon={<Icon name='refresh' size='7' />} />)
		await waitFor(() =>
			expect(labelWithText(resolveGlyph('refresh'))!.fontSize).toBe(getFontSize('7')),
		)
	})

	for (const [size, diameter] of [
		[undefined, 16],
		['xs', 12],
		['xl', 20],
	] as const) {
		it(`sizes a Spinner icon to the ${size ?? 'default'} button's icon size in the theme's text colour`, async () => {
			await frameOf(
				<>
					<ThemeProbe />
					<Button size={size} icon={<Spinner />} />
				</>,
			)
			const spinner = createdSpinners().at(-1)!
			await waitFor(() => expect(spinner.getFrame().width).toBeCloseTo(diameter, 0))
			expect(spinner.getFrame().height).toBeCloseTo(diameter, 0)
			expect(spinner.size).toBe('small')
			expect(spinner.color).toBe(processColor(probed!.color))
		})
	}

	it("keeps a Spinner icon's own size and colour", async () => {
		await frameOf(
			<>
				<ThemeProbe />
				<Button icon={<Spinner size='large' color='danger' />} />
			</>,
		)
		const spinner = createdSpinners().at(-1)!
		await waitFor(() => expect(spinner.getFrame().width).toBeCloseTo(SPINNER_DIAMETER.large, 0))
		expect(spinner.size).toBe('large')
		expect(spinner.color).toBe(processColor(probed!.danger))
	})
})

function PressProbe({ onPress, onPressIn }: { onPress: () => void; onPressIn: () => void }) {
	globalThis.__pressRecognizers = usePressable({ onPress, onPressIn, scale: 0.875 })
	return null
}

declare global {
	var __pressRecognizers: ReturnType<typeof usePressable>
}

describe('usePressable', () => {
	it('calls onPressIn when the press begins and onPress when it ends', async () => {
		const onPress = fn()
		const onPressIn = fn()
		await render(<PressProbe onPress={onPress} onPressIn={onPressIn} />)
		const recognizer = globalThis.__pressRecognizers![0] as unknown as {
			onLongPress: (r: { state: GestureRecognizerState }, view: unknown) => void
		}
		const view = {
			animateSpring: (_d: number, _r: number, changes: () => void) => {
				changes()
				return { startAnimation: () => {}, stopAnimation: () => {} }
			},
			setScale: () => {},
			opacity: 1,
		}
		recognizer.onLongPress({ state: GestureRecognizerState.Began }, view)
		await waitFor(() => expect(onPressIn).toHaveBeenCalledTimes(1))
		expect(onPress).not.toHaveBeenCalled()
		recognizer.onLongPress({ state: GestureRecognizerState.Ended }, view)
		expect(onPress).toHaveBeenCalledTimes(1)
		recognizer.onLongPress({ state: GestureRecognizerState.Cancelled }, view)
		expect(onPress).toHaveBeenCalledTimes(1)
	})
})
