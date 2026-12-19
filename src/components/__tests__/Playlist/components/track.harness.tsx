import { NavigationContext } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { use } from 'react'
import { View, type ViewRef } from 'nitro-ui-renderer'
import PlaylistTrack from '../../../Playlist/components/track'
import { PlaylistContext } from '../../../../providers/Playlist'
import useJellifyStore from '../../../../stores/auth'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { displayScale, upstreamRowPixels } from '../../../../__tests__/support/row-height'

const playlist: BaseItemDto = { Id: 'playlist-1', Name: 'Sunday Chill', Type: 'Playlist' }

const track: BaseItemDto = {
	Id: 'track-1',
	Name: 'The Secret Windows',
	RunTimeTicks: 230_000_000,
	ArtistItems: [{ Name: 'Granite Sky' }],
}

function Row({ editing }: { editing: boolean }) {
	const defaults = use(PlaylistContext)
	return (
		<PlaylistContext value={{ ...defaults, playlist, playlistTracks: [track], editing }}>
			<PlaylistTrack item={track} index={0} />
		</PlaylistContext>
	)
}

async function heightOf(editing: boolean) {
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	let view: ViewRef | null = null
	const mounted = await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<NavigationContext.Provider value={{ navigate: fn(), dispatch: fn() } as never}>
					<View
						ref={(node) => {
							view = node
						}}
						layout={{ width: 400 }}>
						<Row editing={editing} />
					</View>
				</NavigationContext.Provider>
			</QueryClientProvider>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	const { height } = view!.getFrame()
	await mounted.unmount()
	return height
}

describe('Playlist track row', () => {
	it('keeps its height in edit mode, like upstream which gives the edit row no height', async () => {
		const editing = await heightOf(true)
		expect(editing).toBeCloseTo(await heightOf(false), 1)
		const upstream = upstreamRowPixels()
		if (upstream !== undefined) expect(Math.round(editing * displayScale)).toBe(upstream)
	})
})
