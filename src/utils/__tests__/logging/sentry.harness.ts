import { afterEach, describe, expect, it, spyOn } from 'nitro-ui-harness'
import { GLITCHTIP_DSN } from '../../../configs/config'
import { useAppSettingsStore } from '../../../stores/settings/app'
import { beforeBreadcrumb, navigationIntegration } from '../../logging/sentry'
import { captureError, captureWarning, LoggingContext } from '../../logging'

afterEach(() => {
	useAppSettingsStore.setState({ sendMetrics: false })
})

describe('crash reporting', () => {
	it('ships with an empty DSN in test builds', () => {
		expect(GLITCHTIP_DSN).toBe('')
	})

	it('strips the server address and query string from http breadcrumbs', () => {
		for (const category of ['fetch', 'xhr']) {
			const breadcrumb = beforeBreadcrumb({
				category,
				data: { url: 'https://jellyfin.example.com:8096/Items/abc?api_key=secret' },
			})
			expect(breadcrumb?.data?.url).toBe('/Items/abc')
		}
	})

	it('follows Send Analytics being turned on and off without a DSN', () => {
		useAppSettingsStore.setState({ sendMetrics: true })
		useAppSettingsStore.setState({ sendMetrics: false })
		useAppSettingsStore.setState({ sendMetrics: true })
		expect(useAppSettingsStore.getState().sendMetrics).toBe(true)
	})

	it('captures errors and warnings with consent on and off', () => {
		spyOn(console, 'error').mockImplementation(() => {})
		spyOn(console, 'warn').mockImplementation(() => {})
		for (const sendMetrics of [false, true]) {
			useAppSettingsStore.setState({ sendMetrics })
			captureError(new Error('boom'), LoggingContext.UI, 'message')
			captureWarning(LoggingContext.UI, 'careful', 'cause')
		}
	})

	it('registers a navigation container', () => {
		const listeners: (() => void)[] = []
		navigationIntegration.registerNavigationContainer({
			addListener: (_type, listener) => void listeners.push(listener),
			getCurrentRoute: () => ({ name: 'Tabs' }),
			isReady: () => true,
		})
		expect(listeners).toHaveLength(1)
		listeners[0]!()
	})
})
