import '../../../__tests__/support/app-setup'
import { expect, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import InstantMixQueryKey from '../../../api/queries/instant-mix/keys'
import { swipeActionsSuite } from '../../../__tests__/support/swipe'

swipeActionsSuite('Instant Mix', async (get, userId) => {
	const { Items: albums } = (await get(
		`/Users/${userId}/Items?IncludeItemTypes=MusicAlbum&Recursive=true&SortBy=SortName&Limit=1`,
	)) as { Items: BaseItemDto[] }
	const album = albums[0]!
	return {
		open: async () => {
			await render(
				<QueryClientProvider client={queryClient}>
					<Root />
				</QueryClientProvider>,
			)
			await waitFor(() => expect(navigationRef.getCurrentRoute()?.name).toBe('HomeScreen'), {
				timeout: 10000,
			})
			navigationRef.dispatch(CommonActions.navigate('InstantMix', { item: album }))
			await waitFor(() => expect(navigationRef.getCurrentRoute()?.name).toBe('InstantMix'))
			return waitFor(
				() => {
					const mix = queryClient.getQueryData<BaseItemDto[]>(InstantMixQueryKey(album))
					expect(mix!.length).toBeGreaterThan(2)
					return mix!
				},
				{ timeout: 15000 },
			)
		},
	}
})
