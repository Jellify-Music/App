import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { NavigationContainer, createStackNavigator } from 'nitro-ui-navigation'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import navigationRef from '../navigation'
import { bindSheetRoutes } from '../sheets'
import type { RootStackParamList } from '../types'
import { nativeSheetOptions } from '../../utils/navigating/form-sheet'
import { getJellifyNavTheme } from '../../components/theme'
import { ThemeProvider } from '../../theme/ThemeProvider'
import usePlayerStore from '../../stores/player'
import useAddToPlaylistSheetStore, {
	closeAddToPlaylistSheet,
	openAddToPlaylistSheet,
} from '../../stores/add-to-playlist'
import { deviceServer } from '../../__tests__/support/device-server'

const RootStack = createStackNavigator<RootStackParamList>()

const Blank = () => <View layout={{ height: 200 }} />

const track = { Id: 'track', Type: BaseItemKind.Audio, Name: 'Track' }

function Bound() {
	useEffect(() => bindSheetRoutes(), [])
	return null
}

async function renderRoot() {
	await render(
		<ThemeProvider>
			<NavigationContainer ref={navigationRef} theme={getJellifyNavTheme('haze', 'dark')}>
				<RootStack.Navigator screenOptions={{ headerShown: false }}>
					<RootStack.Screen name='Tabs' component={Blank} />
					<RootStack.Screen
						name='Player'
						component={Blank}
						options={nativeSheetOptions([1])}
					/>
					<RootStack.Screen
						name='AddToPlaylist'
						component={Blank}
						options={nativeSheetOptions()}
					/>
				</RootStack.Navigator>
				<Bound />
			</NavigationContainer>
		</ThemeProvider>,
	)
	await waitFor(() => expect(navigationRef.isReady()).toBe(true))
}

const openedAddToPlaylist = () => !!useAddToPlaylistSheetStore.getState().params

const routeNames = () => navigationRef.getRootState()?.routes.map((route) => route.name)

beforeEach(() => {
	usePlayerStore.getState().setPlayerOpen(false)
	closeAddToPlaylistSheet()
})

afterEach(() => {
	usePlayerStore.getState().setPlayerOpen(false)
	closeAddToPlaylistSheet()
})

describe('Sheet routes', () => {
	it('push a sheet when its store opens and remove it when it closes', async () => {
		await renderRoot()
		usePlayerStore.getState().setPlayerOpen(true)
		expect(routeNames()).toEqual(['Tabs', 'Player'])
		usePlayerStore.getState().setPlayerOpen(false)
		expect(routeNames()).toEqual(['Tabs'])
	})

	it('stack a second sheet over the player and close the player under it', async () => {
		await renderRoot()
		usePlayerStore.getState().setPlayerOpen(true)
		openAddToPlaylistSheet({ tracks: [track] })
		expect(routeNames()).toEqual(['Tabs', 'Player', 'AddToPlaylist'])
		usePlayerStore.getState().setPlayerOpen(false)
		expect(routeNames()).toEqual(['Tabs', 'AddToPlaylist'])
		closeAddToPlaylistSheet()
		expect(routeNames()).toEqual(['Tabs'])
	})

	it('clear the store when the sheet is dismissed by navigation', async () => {
		await renderRoot()
		openAddToPlaylistSheet({ tracks: [track] })
		navigationRef.goBack()
		await waitFor(() => expect(routeNames()).toEqual(['Tabs']))
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
		await waitFor(() => expect(openedAddToPlaylist()).toBe(false))
	})

	if (Platform.OS === 'android')
		it('close the top sheet on Back, then the one under it', async () => {
			await renderRoot()
			usePlayerStore.getState().setPlayerOpen(true)
			openAddToPlaylistSheet({ tracks: [track] })
			await waitFor(() => expect(routeNames()).toEqual(['Tabs', 'Player', 'AddToPlaylist']))
			expect((await deviceServer('/back')).ok).toBe(true)
			await waitFor(() => expect(openedAddToPlaylist()).toBe(false), { timeout: 5000 })
			expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
			expect((await deviceServer('/back')).ok).toBe(true)
			await waitFor(() => expect(usePlayerStore.getState().isPlayerOpen).toBe(false), {
				timeout: 5000,
			})
		}, 30000)
})
