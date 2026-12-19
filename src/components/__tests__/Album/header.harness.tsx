import { NavigationContext } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, cleanup, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import AlbumTrackListHeader from '../../Album/header'
import useJellifyStore from '../../../stores/auth'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { labelWithText } from '../../../__tests__/support/labels'

const album: BaseItemDto = {
	Id: 'album-1',
	Name: 'Album',
	ProductionYear: 2012,
	RunTimeTicks: 24_500_000_000,
	AlbumArtists: [{ Id: 'artist-1', Name: 'Artist' }],
}

async function renderHeader() {
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<NavigationContext.Provider value={{ navigate: fn(), dispatch: fn() } as never}>
					<AlbumTrackListHeader album={album} />
				</NavigationContext.Provider>
			</QueryClientProvider>
		</ThemeProvider>,
	)
}

describe('Album header', () => {
	afterEach(async () => {
		await cleanup()
		useJellifyStore.getState().setUser(undefined)
	})

	it('renders the year with tabular figures, like upstream', async () => {
		await renderHeader()
		const year = await waitFor(() => {
			const label = labelWithText('2012')
			expect(label).toBeDefined()
			return label!
		})
		expect(year.tabularNumbers).toBe(true)
	})

	it('renders the runtime with tabular figures, like upstream', async () => {
		await renderHeader()
		const runtime = await waitFor(() => {
			const label = labelWithText('40:50')
			expect(label).toBeDefined()
			return label!
		})
		expect(runtime.tabularNumbers).toBe(true)
	})
})
