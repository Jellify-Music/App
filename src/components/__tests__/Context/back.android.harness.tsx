import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import ContextSheet from '../../Context'
import { closeContextSheet, openContextSheet, useContextSheet } from '../../../stores/context'
import useJellifyStore from '../../../stores/auth'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { hasPress, recordPresses, stopRecordingPresses } from '../../../__tests__/support/press'
import { deviceServer } from '../../../__tests__/support/device-server'

let current: ReturnType<typeof useContextSheet>

function Probe() {
	current = useContextSheet()
	return null
}

beforeEach(() => {
	const { setServer, setUser } = useJellifyStore.getState()
	setServer({ url: 'http://127.0.0.1:8096', address: '127.0.0.1:8096', publicSystemInfo: {} })
	setUser({ id: 'u1', name: 'demo', accessToken: 'tok' })
	recordPresses()
})

afterEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined })
	closeContextSheet()
	stopRecordingPresses()
})

describe('Context sheet on Android', () => {
	it('closes on Back instead of leaving the app', async () => {
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<ThemeProvider>
					<View layout={{ width: 400, height: 800 }}>
						<Probe />
						<ContextSheet />
					</View>
				</ThemeProvider>
			</QueryClientProvider>,
		)
		openContextSheet({ item: { Id: 'track', Type: BaseItemKind.Audio, Name: 'Track' } })
		await waitFor(() =>
			expect(hasPress(i18n.t('context.addToFavorites' as 'context.goTo'))).toBe(true),
		)
		expect((await deviceServer('/back')).ok).toBe(true)
		await waitFor(() => expect(current).toBeUndefined(), { timeout: 5000 })
	}, 30000)
})
