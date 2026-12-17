import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import { usePressGesture } from '../../gestures/press'

type PressRecognizer = {
	onLongPress: (
		event: { state: GestureRecognizerState; numberOfTouches: number },
		view: unknown,
	) => void
}

const handlers = { onBegin: fn(), onDeactivate: fn() }

let target: { recognizer: PressRecognizer; view: ViewRef | null } | undefined

function Target() {
	const gesture = usePressGesture(handlers)
	const recognizer = gesture.recognizers[0] as unknown as PressRecognizer
	return (
		<View
			layout={{ height: 60 }}
			gestureRecognizers={gesture.recognizers}
			ref={(view) => {
				target = { recognizer, view }
			}}
		/>
	)
}

const send = (state: GestureRecognizerState) =>
	target!.recognizer.onLongPress({ state, numberOfTouches: 1 }, target!.view)

describe('usePressGesture', () => {
	it('begins on touch down and activates on release', async () => {
		await render(<Target />)
		await waitFor(() => expect(target).toBeDefined())
		send(GestureRecognizerState.Began)
		expect(handlers.onBegin).toHaveBeenCalledTimes(1)
		expect(handlers.onDeactivate).not.toHaveBeenCalled()
		send(GestureRecognizerState.Ended)
		expect(handlers.onDeactivate).toHaveBeenCalledTimes(1)
	})
})
