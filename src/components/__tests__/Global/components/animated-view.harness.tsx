import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import {
	Animated,
	fadeInFromBelow,
	useAnimatedStyle,
	useAnimatedValue,
	type AnimationStyle,
} from 'app-animations'
import { View, type ViewRef } from 'nitro-ui-renderer'

const HIDDEN = { opacity: 0, scale: 0.8 }
const SHOWN = { opacity: 1, scale: 1 }

describe('Animated.View', () => {
	it('fades and slides in when it mounts', async () => {
		let child: ViewRef | null = null
		await render(
			<Animated.View {...fadeInFromBelow}>
				<View
					ref={(view) => {
						child = view
					}}
					layout={{ width: 50, height: 50 }}
				/>
			</Animated.View>,
		)
		await waitFor(() => {
			const motion = child!.parent!
			expect(motion.opacity).toBe(1)
			expect(motion.translation.y).toBeCloseTo(0, 1)
		})
	})

	it('stays as it is until `animate` changes', async () => {
		let child: ViewRef | null = null
		const content = (animate: AnimationStyle) => (
			<Animated.View initial={HIDDEN} animate={animate}>
				<View
					ref={(view) => {
						child = view
					}}
					layout={{ width: 50, height: 50 }}
				/>
			</Animated.View>
		)
		const screen = await render(content(HIDDEN))
		await new Promise((resolve) => setTimeout(resolve, 400))
		expect(child!.parent!.opacity).toBe(0)

		await screen.rerender(content(SHOWN))
		await waitFor(() => expect(child!.parent!.opacity).toBe(1))
	})

	it('follows a value next to a fixed style, and hands out its view', async () => {
		let target: ViewRef | null = null
		let position: Animated.Value | undefined
		function Follower({ radius }: { radius: number }) {
			const x = useAnimatedValue(10)
			const slide = useAnimatedStyle(x, (value) => ({ translateX: value }))
			position = x
			return (
				<Animated.View
					ref={(view) => {
						target = view
					}}
					style={[{ cornerRadius: radius }, slide]}
					layout={{ width: 50, height: 50 }}
				/>
			)
		}
		const screen = await render(<Follower radius={4} />)
		await waitFor(() => expect(target).toBeTruthy())
		expect(target!.translation.x).toBe(10)
		expect(target!.cornerRadius).toBe(4)

		position!.set(20)
		expect(target!.translation.x).toBe(20)

		await screen.rerender(<Follower radius={6} />)
		await waitFor(() => expect(target!.cornerRadius).toBe(6))
		expect(target!.translation.x).toBe(20)

		position!.animateTo(40)
		await waitFor(() => expect(Math.round(target!.translation.x)).toBe(40))
	})
})
