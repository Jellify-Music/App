import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, useRootContext, useSafeAreaInsets, type ViewRef } from 'nitro-ui-renderer'
import { LoginContainer } from '../../Login'

function InsetsProbe({ onInsets }: { onInsets: (top: number, left: number) => void }) {
	const { top, left } = useSafeAreaInsets()
	onInsets(top, left)
	return null
}

describe('LoginContainer', () => {
	it('renders its children', async () => {
		let content: ViewRef | null = null
		await render(
			<LoginContainer>
				<View
					ref={(node) => {
						content = node
					}}
					layout={{ flex: 1 }}>
					<Text>Login content</Text>
				</View>
			</LoginContainer>,
		)
		await waitFor(() => expect(content!.getFrame().width).toBeGreaterThan(0))
		expect(content!.getFrame().height).toBeGreaterThan(0)
	})

	it('keeps its children inside the safe area', async () => {
		let content: ViewRef | null = null
		let top = -1
		let left = -1
		await render(
			<LoginContainer>
				<InsetsProbe
					onInsets={(insetTop, insetLeft) => {
						top = insetTop
						left = insetLeft
					}}
				/>
				<View
					ref={(node) => {
						content = node
					}}
					layout={{ flex: 1 }}
				/>
			</LoginContainer>,
		)
		await waitFor(() => expect(content!.getFrame().width).toBeGreaterThan(0))
		const frame = content!.getFrameInWindow()
		expect(frame.y).toBeCloseTo(top, 0)
		expect(frame.x).toBeCloseTo(left, 0)
	})

	it('has the insets the root view reports once the window is laid out', async () => {
		let hookInsets: ReturnType<typeof useSafeAreaInsets> | undefined
		let rootView: ReturnType<typeof useRootContext>['view'] | undefined
		function Probe() {
			hookInsets = useSafeAreaInsets()
			rootView = useRootContext().view
			return null
		}
		await render(
			<LoginContainer>
				<Probe />
			</LoginContainer>,
		)
		await waitFor(() => expect(rootView).toBeDefined())
		await new Promise((resolve) => setTimeout(resolve, 1000))
		const { top, right, bottom, left } = rootView!.safeAreaInsets
		expect(hookInsets).toEqual({ top, right, bottom, left })
	})
})
