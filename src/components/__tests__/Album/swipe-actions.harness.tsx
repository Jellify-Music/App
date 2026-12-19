import '../../../__tests__/support/app-setup'
import { expect, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import { swipeActionsSuite } from '../../../__tests__/support/swipe'

swipeActionsSuite('Album', async (get, userId) => {
	const { Items: albums } = (await get(
		`/Users/${userId}/Items?IncludeItemTypes=MusicAlbum&Recursive=true&SortBy=SortName&Limit=20`,
	)) as { Items: BaseItemDto[] }
	for (const album of albums) {
		const { Items: tracks } = (await get(
			`/Users/${userId}/Items?ParentId=${album.Id}&IncludeItemTypes=Audio&Recursive=true&SortBy=ParentIndexNumber,IndexNumber,SortName`,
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
				navigationRef.dispatch(CommonActions.navigate('Album', { album }))
				await waitFor(() => expect(navigationRef.getCurrentRoute()?.name).toBe('Album'))
				return tracks
			},
		}
	}
	throw new Error('No fixture album with three tracks')
})
