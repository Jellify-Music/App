import { describe, expect, fn, it, render } from 'nitro-ui-harness'
import { GestureRecognizerState } from 'nitro-ui-renderer'
import { usePressable, type PressableOptions } from '../pressable'
import { holdNested, pressedView } from '../../__tests__/support/press'

type Recognizer = {
	onLongPress: (event: { state: GestureRecognizerState }, view: unknown) => void
}

const recognizers: Record<string, Recognizer> = {}

function Probe({ name, ...options }: PressableOptions & { name: string }) {
	recognizers[name] = usePressable(options)![0] as unknown as Recognizer
	return null
}

function handlers() {
	return { onPress: fn(), onPressIn: fn(), onLongPress: fn() }
}

const nextTurn = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('usePressable', () => {
	it('gives a touch to the inner pressable, leaving the outer one unpressed (Android delivery)', async () => {
		const outer = handlers()
		const inner = { onPress: fn(), onPressIn: fn() }
		await render(
			<>
				<Probe name='outer' opacity={0.5} {...outer} />
				<Probe name='inner' opacity={0.6} {...inner} />
			</>,
		)

		const [outerView, innerView] = await holdNested(700, recognizers.outer!, recognizers.inner!)

		expect(outerView!.opacity).toBe(1)
		expect(innerView!.opacity).toBe(0.6)
		expect(outer.onPressIn).not.toHaveBeenCalled()
		expect(outer.onLongPress).not.toHaveBeenCalled()
		expect(outer.onPress).not.toHaveBeenCalled()
		expect(inner.onPressIn).toHaveBeenCalledTimes(1)
		expect(inner.onPress).toHaveBeenCalledTimes(1)
	})

	it('still presses an outer pressable around an inner one without a handler', async () => {
		const outer = handlers()
		await render(
			<>
				<Probe name='outer' scale={0.9} {...outer} />
				<Probe name='inner' opacity={0.6} />
			</>,
		)

		const [outerView, innerView] = await holdNested(100, recognizers.outer!, recognizers.inner!)

		expect(outerView!.scale).toBe(0.9)
		expect(innerView!.opacity).toBe(0.6)
		expect(outer.onPressIn).toHaveBeenCalledTimes(1)
		expect(outer.onPress).toHaveBeenCalledTimes(1)
	})

	it('dims a pressable touched on its own at touch-down and calls onPressIn once the touch settles', async () => {
		const own = handlers()
		await render(<Probe name='own' opacity={0.5} {...own} />)
		const view = pressedView()

		recognizers.own!.onLongPress({ state: GestureRecognizerState.Began }, view)

		expect(view.opacity).toBe(0.5)
		await nextTurn()
		expect(own.onPressIn).toHaveBeenCalledTimes(1)
		recognizers.own!.onLongPress({ state: GestureRecognizerState.Ended }, view)
		expect(view.opacity).toBe(1)
		expect(own.onPress).toHaveBeenCalledTimes(1)
	})

	it('un-presses the outer pressable as soon as an inner one with a handler begins', async () => {
		const outer = handlers()
		await render(
			<>
				<Probe name='outer' opacity={0.5} {...outer} />
				<Probe name='inner' opacity={0.6} onPress={fn()} />
			</>,
		)
		const outerView = pressedView()
		const innerView = pressedView()

		recognizers.outer!.onLongPress({ state: GestureRecognizerState.Began }, outerView)
		expect(outerView.opacity).toBe(0.5)
		recognizers.inner!.onLongPress({ state: GestureRecognizerState.Began }, innerView)

		expect(outerView.opacity).toBe(1)
		expect(innerView.opacity).toBe(0.6)
		recognizers.outer!.onLongPress({ state: GestureRecognizerState.Ended }, outerView)
		recognizers.inner!.onLongPress({ state: GestureRecognizerState.Ended }, innerView)
		expect(outer.onPressIn).not.toHaveBeenCalled()
	})

	it('reports a tap released before the press settles', async () => {
		const own = handlers()
		await render(<Probe name='own' opacity={0.5} {...own} />)
		const view = pressedView()

		recognizers.own!.onLongPress({ state: GestureRecognizerState.Began }, view)
		recognizers.own!.onLongPress({ state: GestureRecognizerState.Ended }, view)

		expect(own.onPressIn).toHaveBeenCalledTimes(1)
		expect(own.onPress).toHaveBeenCalledTimes(1)
		expect(view.opacity).toBe(1)
		await nextTurn()
		expect(own.onPressIn).toHaveBeenCalledTimes(1)
	})
})
