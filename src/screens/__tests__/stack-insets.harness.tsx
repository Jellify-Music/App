import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../index'
import navigationRef from '../navigation'
import { DisplayProvider } from '../../providers/Display/display-provider'
import useJellifyStore from '../../stores/auth'
import { RecentlyPlayedArtistsQueryKey } from '../../api/queries/recents/keys'
import {
	hasText,
	recordPresses,
	stopRecordingPresses,
	viewOfText,
} from '../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }
const CONTENT = 'Recent Artists'

/** Upstream's "Recent Artists" heading starts 6.9 dp from the window's left edge, under the cutout. */
const UPSTREAM_CONTENT_LEFT = 6.9

const artist = (id: string): BaseItemDto => ({
	Id: id,
	Name: `Artist ${id}`,
	Type: BaseItemKind.MusicArtist,
})

describe('stack screen with a header', () => {
	afterEach(async () => {
		stopRecordingPresses()
		useJellifyStore.getState().setUser(undefined)
		await cleanup()
	})

	it('lays its content out to the window edges, as only the header is inset by the cutout', async () => {
		useJellifyStore.getState().setUser(user)
		recordPresses()
		const client = new QueryClient()
		client.setQueryData(RecentlyPlayedArtistsQueryKey(user, undefined), {
			pages: [[artist('r1'), artist('r2')]],
			pageParams: [0],
		})
		await render(
			<QueryClientProvider client={client}>
				<DisplayProvider>
					<Root />
				</DisplayProvider>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(navigationRef.getCurrentRoute()?.name).toBe('HomeScreen'))
		await waitFor(() => expect(hasText(CONTENT)).toBe(true), { timeout: 10_000 })
		await waitFor(() =>
			expect(viewOfText(CONTENT)!.getFrameInWindow().width).toBeGreaterThan(0),
		)
		const { x } = viewOfText(CONTENT)!.getFrameInWindow()
		expect(x).toBeCloseTo(UPSTREAM_CONTENT_LEFT, 0)
	})
})
