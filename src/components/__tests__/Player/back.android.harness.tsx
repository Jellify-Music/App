import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import ContextSheet from '../../Context'
import { PlayerProvider } from '../../../providers/Player'
import usePlayerStore from '../../../stores/player'
import useJellifyStore from '../../../stores/auth'
import i18n from '../../../i18n'
import { closeContextSheet, openContextSheet, useContextSheet } from '../../../stores/context'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { hasPress, recordPresses, stopRecordingPresses } from '../../../__tests__/support/press'
import { deviceServer } from '../../../__tests__/support/device-server'

let probe: ViewRef | null = null
let context: ReturnType<typeof useContextSheet>

function ContextProbe() {
	context = useContextSheet()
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
	usePlayerStore.getState().setPlayerOpen(false)
	closeContextSheet()
	stopRecordingPresses()
})

async function renderPlayerWithContextSheet() {
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<ThemeProvider>
				<View layout={{ width: 400, height: 800 }}>
					<ContextProbe />
					<PlayerProvider>
						<View
							ref={(view) => {
								probe = view
							}}
							layout={{ height: 400 }}
						/>
					</PlayerProvider>
					<ContextSheet />
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
	usePlayerStore.getState().setPlayerOpen(true)
	await waitFor(() => expect(probe?.getFrame().height).toBeGreaterThan(0), { timeout: 10_000 })
}

const back = async () => expect((await deviceServer('/back')).ok).toBe(true)

describe('Player sheet on Android', () => {
	it('closes on Back instead of leaving the app', async () => {
		await renderPlayerWithContextSheet()
		await back()
		await waitFor(() => expect(usePlayerStore.getState().isPlayerOpen).toBe(false), {
			timeout: 5000,
		})
	}, 30000)

	it('closes a context sheet opened over it first, then closes on the next Back', async () => {
		await renderPlayerWithContextSheet()
		openContextSheet({ item: { Id: 'track', Type: BaseItemKind.Audio, Name: 'Track' } })
		await waitFor(() =>
			expect(hasPress(i18n.t('context.addToFavorites' as 'context.goTo'))).toBe(true),
		)
		await back()
		await waitFor(() => expect(context).toBeUndefined(), { timeout: 5000 })
		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
		await back()
		await waitFor(() => expect(usePlayerStore.getState().isPlayerOpen).toBe(false), {
			timeout: 5000,
		})
	}, 30000)
})
