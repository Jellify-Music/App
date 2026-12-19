import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import InternetConnectionWatcher from '../../Network/internetConnectionWatcher'
import { networkStatusTypes } from '../../Network/network-status-types'
import { useNetworkStore } from '../../../stores/network'

const mount = async () => {
	let container: ViewRef | null = null
	useNetworkStore.getState().setNetworkStatus(null)
	await render(
		<View
			ref={(node) => {
				container = node
			}}
			layout={{ alignItems: 'stretch' }}>
			<InternetConnectionWatcher />
		</View>,
	)
	return () => container?.getFrame().height ?? -1
}

describe('InternetConnectionWatcher', () => {
	it('is hidden at start', async () => {
		const height = await mount()
		expect(height()).toBe(0)
	})

	it('shows the banner when the status is DISCONNECTED', async () => {
		const height = await mount()
		useNetworkStore.getState().setNetworkStatus(networkStatusTypes.DISCONNECTED)
		await waitFor(() => expect(height()).toBeGreaterThan(0))
	})

	it("opens the banner to upstream's getTokenValue('8'), the 22 point radius token", async () => {
		const height = await mount()
		useNetworkStore.getState().setNetworkStatus(networkStatusTypes.DISCONNECTED)
		await waitFor(() => expect(height()).toBeGreaterThan(0))
		await new Promise((resolve) => setTimeout(resolve, 1000))
		expect(height()).toBeCloseTo(22, 0)
	})

	it('keeps the banner for ONLINE, then hides it after the timers', async () => {
		const height = await mount()
		useNetworkStore.getState().setNetworkStatus(networkStatusTypes.DISCONNECTED)
		await waitFor(() => expect(height()).toBeGreaterThan(0))
		useNetworkStore.getState().setNetworkStatus(networkStatusTypes.ONLINE)
		await waitFor(() => expect(height()).toBeGreaterThan(0))
		await waitFor(() => expect(height()).toBe(0), { timeout: 6000 })
	})
})
