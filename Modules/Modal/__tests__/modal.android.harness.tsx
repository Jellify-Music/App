import { useEffect } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import { Modal } from '../src'
import { deviceServer } from '../../../src/__tests__/support/device-server'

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

async function recreateActivity() {
	expect((await deviceServer('/recreate')).ok).toBe(true)
}

describe('Modal on Android', () => {
	it('shows a visible modal again after the Activity is recreated', async () => {
		let probed: { safeAreaInsets: { top: number } } | undefined
		await render(
			<Modal visible transparent animationType='none'>
				<View
					ref={(view) => {
						if (view) probed = view
					}}
					layout={{ flex: 1 }}
				/>
			</Modal>,
		)
		await waitFor(() => expect(probed?.safeAreaInsets.top ?? 0).toBeGreaterThan(0))
		await recreateActivity()
		await waitFor(() => expect(probed?.safeAreaInsets.top ?? 0).toBeGreaterThan(0), {
			timeout: 5000,
		})
	}, 60000)

	it('unmounts children when the Activity is recreated during the fade-out', async () => {
		const counts = { mounts: 0, unmounts: 0 }
		const Tracked = tracked(counts)
		const element = (visible: boolean) => (
			<Modal visible={visible} transparent animationType='fade'>
				<Tracked />
			</Modal>
		)
		const view = await render(element(true))
		await waitFor(() => expect(counts.mounts).toBe(1))
		expect((await deviceServer('/animator-scale/100')).ok).toBe(true)
		try {
			await view.rerender(element(false))
			await recreateActivity()
			await waitFor(() => expect(counts.unmounts).toBe(1), { timeout: 5000 })
		} finally {
			await deviceServer('/restore')
		}
	}, 60000)
})
