import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { usePressable } from '../../../theme/pressable'
import { errorUtils, installGlobalErrorHandler } from '../../logging/globalErrorHandler'

type PressRecognizer = {
	onLongPress: (
		event: { state: GestureRecognizerState; numberOfTouches: number },
		view: unknown,
	) => void
}

let press: PressRecognizer | undefined
let pressed: ViewRef | null = null

function Row({ onPress }: { onPress: () => void }) {
	press = usePressable({ onPress })![0] as unknown as PressRecognizer
	return (
		<View
			layout={{ height: 60 }}
			gestureRecognizers={[press as never]}
			ref={(view) => {
				pressed = view
			}}
		/>
	)
}

describe('global error handler', () => {
	const reported: unknown[] = []

	it('installs an ErrorUtils', () => {
		installGlobalErrorHandler()
		expect((globalThis as { ErrorUtils?: unknown }).ErrorUtils).toBe(errorUtils)
		errorUtils.setGlobalHandler((error) => void reported.push(error))
	})

	it('reports errors thrown from a timer, an animation frame and a microtask', async () => {
		const timer = new Error('timer')
		const frame = new Error('frame')
		const microtask = new Error('microtask')
		setTimeout(() => {
			throw timer
		}, 0)
		requestAnimationFrame(() => {
			throw frame
		})
		queueMicrotask(() => {
			throw microtask
		})
		await waitFor(() =>
			expect(reported).toEqual(expect.arrayContaining([timer, frame, microtask])),
		)
	})

	it('reports an error thrown from a press handler', async () => {
		const error = new Error('press')
		await render(
			<ThemeProvider>
				<Row
					onPress={() => {
						throw error
					}}
				/>
			</ThemeProvider>,
		)
		await waitFor(() => expect(pressed).not.toBeNull())
		press!.onLongPress({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, pressed)
		press!.onLongPress({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, pressed)
		await waitFor(() => expect(reported).toContain(error))
	})
})
