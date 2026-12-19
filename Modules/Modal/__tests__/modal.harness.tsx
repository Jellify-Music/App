import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import { Modal } from '../src'
import type { ModalAnimationType } from '../src'

type Probed = {
	getFrame: () => { width: number; height: number }
	parent?: { backgroundColor?: number }
}
type Counts = { mounts: number; unmounts: number }

function tracked(counts: Counts) {
	return function Tracked() {
		useEffect(() => {
			counts.mounts += 1
			return () => {
				counts.unmounts += 1
			}
		}, [])
		return <View layout={{ flex: 1 }} />
	}
}

function Probe({
	visible,
	animationType,
	transparent = true,
	onView,
	children,
}: {
	visible: boolean
	animationType: ModalAnimationType
	transparent?: boolean
	onView: (view: Probed) => void
	children?: ReactNode
}) {
	return (
		<Modal visible={visible} transparent={transparent} animationType={animationType}>
			<View
				ref={(view) => {
					if (view) onView(view)
				}}
				layout={{ flex: 1 }}>
				{children}
			</View>
		</Modal>
	)
}

describe('Modal', () => {
	for (const animationType of ['fade', 'none'] as const) {
		it(`lays its content out at window size with animationType ${animationType}`, async () => {
			let probed: Probed | undefined
			const counts = { mounts: 0, unmounts: 0 }
			const Tracked = tracked(counts)
			const view = await render(
				<Probe
					visible
					animationType={animationType}
					onView={(view) => {
						probed = view
					}}>
					<Tracked />
				</Probe>,
			)
			await waitFor(() => {
				const frame = probed?.getFrame()
				expect(frame?.width ?? 0).toBeGreaterThan(0)
				expect(frame?.height ?? 0).toBeGreaterThan(frame?.width ?? 0)
			})
			await view.rerender(
				<Probe visible={false} animationType={animationType} onView={() => undefined}>
					<Tracked />
				</Probe>,
			)
			await waitFor(() => expect(counts.unmounts).toBe(1), { timeout: 5000 })
		})
	}

	for (const animationType of ['fade', 'none'] as const) {
		it(`unmounts children after visible changes to hidden with animationType ${animationType}`, async () => {
			const counts = { mounts: 0, unmounts: 0 }
			const Tracked = tracked(counts)
			const view = await render(
				<Modal visible animationType={animationType}>
					<Tracked />
				</Modal>,
			)
			await waitFor(() => expect(counts.mounts).toBe(1), { timeout: 5000 })
			expect(counts.unmounts).toBe(0)
			await view.rerender(
				<Modal visible={false} animationType={animationType}>
					<Tracked />
				</Modal>,
			)
			await waitFor(() => expect(counts.unmounts).toBe(1), { timeout: 5000 })
		})
	}

	it('hides and shows again through visible', async () => {
		const counts = { mounts: 0, unmounts: 0 }
		const Tracked = tracked(counts)
		const element = (visible: boolean, animationType: ModalAnimationType) => (
			<Modal visible={visible} animationType={animationType}>
				<Tracked />
			</Modal>
		)
		const view = await render(element(true, 'fade'))
		await waitFor(() => expect(counts.mounts).toBe(1), { timeout: 5000 })
		await view.rerender(element(false, 'fade'))
		await waitFor(() => expect(counts.unmounts).toBe(1), { timeout: 5000 })
		await view.rerender(element(true, 'fade'))
		await waitFor(() => expect(counts.mounts).toBe(2), { timeout: 5000 })
		await view.rerender(element(false, 'none'))
		await waitFor(() => expect(counts.unmounts).toBe(2), { timeout: 5000 })
	})

	it('unmounts children when hidden before a deferred presentation happens', async () => {
		const front = { mounts: 0, unmounts: 0 }
		const deferred = { mounts: 0, unmounts: 0 }
		const Front = tracked(front)
		const Deferred = tracked(deferred)
		const element = (frontVisible: boolean, deferredVisible: boolean) => (
			<View layout={{ flex: 1 }}>
				<Modal visible={frontVisible} transparent animationType='fade'>
					<Front />
				</Modal>
				<Modal visible={deferredVisible} transparent animationType='none'>
					<Deferred />
				</Modal>
			</View>
		)
		const view = await render(element(true, true))
		await view.rerender(element(true, false))
		await waitFor(() => expect(deferred.unmounts).toBe(1), { timeout: 5000 })
		expect(deferred.mounts).toBe(1)
		await view.rerender(element(false, false))
		await waitFor(() => expect(front.unmounts).toBe(1), { timeout: 5000 })
	})

	it('renders no children while hidden and again once visible', async () => {
		let mounted = 0
		function Child() {
			mounted += 1
			return <View layout={{ flex: 1 }} />
		}
		const hidden = (
			<Modal visible={false} animationType='none'>
				<Child />
			</Modal>
		)
		const shown = (
			<Modal visible animationType='none'>
				<Child />
			</Modal>
		)
		const view = await render(hidden)
		expect(mounted).toBe(0)
		await view.rerender(shown)
		await waitFor(() => expect(mounted).toBeGreaterThan(0))
	})

	it('backs its children with white unless transparent', async () => {
		let probed: Probed | undefined
		const element = (transparent: boolean) => (
			<Probe
				visible
				animationType='none'
				transparent={transparent}
				onView={(view) => {
					probed = view
				}}
			/>
		)
		const view = await render(element(false))
		await waitFor(() => expect(probed?.parent?.backgroundColor).toBe(0xffffffff))
		await view.rerender(element(true))
		await waitFor(() => expect(probed?.parent?.backgroundColor).toBe(0x00000000))
	})

	it('shows an opaque modal', async () => {
		let probed: Probed | undefined
		await render(
			<Probe
				visible
				animationType='none'
				transparent={false}
				onView={(view) => {
					probed = view
				}}
			/>,
		)
		await waitFor(() => {
			const frame = probed?.getFrame()
			expect(frame?.width ?? 0).toBeGreaterThan(0)
			expect(frame?.height ?? 0).toBeGreaterThan(frame?.width ?? 0)
		})
	})
})
