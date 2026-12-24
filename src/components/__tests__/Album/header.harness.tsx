import { NavigationContext } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, cleanup, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import AlbumTrackListHeader from '../../Album/header'
import { AlbumDiscsQueryKey } from '../../../api/queries/album/keys'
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

async function renderHeader(headerAlbum = album, client = new QueryClient()) {
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	await render(
		<ThemeProvider>
			<QueryClientProvider client={client}>
				<NavigationContext.Provider value={{ navigate: fn(), dispatch: fn() } as never}>
					<AlbumTrackListHeader album={headerAlbum} />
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

	it('shows the total of the tracks over the runtime the album was opened with', async () => {
		const folded = { ...album, RunTimeTicks: 10_000_000 }
		const client = new QueryClient()
		client.setQueryData(AlbumDiscsQueryKey(folded), [
			{ title: '1', data: [{ Id: 'track-1', RunTimeTicks: 24_000_000_000 }] },
			{ title: '2', data: [{ Id: 'track-2', RunTimeTicks: 500_000_000 }] },
		])
		await renderHeader(folded, client)
		await waitFor(() => expect(labelWithText('40:50')).toBeDefined())
	})
})
