import '../../../__tests__/support/app-setup'
import { expect, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import { swipeActionsSuite } from '../../../__tests__/support/swipe'

swipeActionsSuite('Playlist', async (get, userId) => {
	const { Items: playlists } = (await get(
		`/Users/${userId}/Items?IncludeItemTypes=Playlist&Recursive=true`,
	)) as { Items: BaseItemDto[] }
	for (const playlist of playlists) {
		const { Items: tracks } = (await get(
			`/Playlists/${playlist.Id}/Items?userId=${userId}&limit=10`,
		)) as { Items: BaseItemDto[] }
		if (tracks.length < 3) continue
		return {
			open: async () => {
				await render(
					<QueryClientProvider client={queryClient}>
						<Root />
					</QueryClientProvider>,
				)
				await waitFor(
					() => expect(navigationRef.getCurrentRoute()?.name).toBe('HomeScreen'),
					{
						timeout: 10000,
					},
				)
				navigationRef.dispatch(
					CommonActions.navigate('Playlist', { playlist, canEdit: true }),
				)
				await waitFor(() => expect(navigationRef.getCurrentRoute()?.name).toBe('Playlist'))
				return tracks
			},
		}
	}
	throw new Error('No fixture playlist with three tracks')
})
