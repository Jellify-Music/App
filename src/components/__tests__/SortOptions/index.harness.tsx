import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import useJellifyStore from '../../../stores/auth'
import useLibraryStore from '../../../stores/library'
import { recordPresses, stopRecordingPresses, viewOfText } from '../../../__tests__/support/press'
import { device, displayScale } from '../../../__tests__/support/row-height'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

/** Upstream's `SizableText size='3'` headings and `Label size='4'` radio labels, in device pixels. */
const UPSTREAM_PIXELS: Record<string, { heading: number; label: number }> = {
	'android@2.625': { heading: 53, label: 58 },
	'ios@3': { heading: 61, label: 67 },
}

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
	useLibraryStore.setState({
		sortBy: { tracks: ItemSortBy.Name, albums: ItemSortBy.Name, artists: ItemSortBy.SortName },
		sortDescending: { tracks: false, albums: false, artists: false },
	})
})

async function openSheet(tab: 'Tracks' | 'Albums' | 'Artists') {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	navigationRef.dispatch(CommonActions.navigate('SortOptions', { currentTab: tab }))
	await waitFor(() => expect(currentRouteName()).toBe('SortOptions'))
}

describe('Sort sheet', () => {
	it('persists the fallback sort for Albums when opened with the default Name', async () => {
		await openSheet('Albums')
		await waitFor(() =>
			expect(useLibraryStore.getState().getSortBy('albums')).toBe(ItemSortBy.SortName),
		)
	})

	it("sizes the headings and radio labels as upstream's text", async () => {
		const upstream = UPSTREAM_PIXELS[device]
		expect(upstream).toBeDefined()
		recordPresses()
		await openSheet('Artists')
		const height = (text: string) =>
			Math.round(viewOfText(text)!.getFrame().height * displayScale)
		await waitFor(() => expect(viewOfText('Sort Order')?.getFrame().height).toBeGreaterThan(0))
		expect(height('Sort By')).toBe(upstream!.heading)
		expect(height('Sort Order')).toBe(upstream!.heading)
		expect(height('Artist')).toBe(upstream!.label)
	})

	it('leaves the stored sort alone for Tracks', async () => {
		await openSheet('Tracks')
		expect(useLibraryStore.getState().getSortBy('tracks')).toBe(ItemSortBy.Name)
	})
})
