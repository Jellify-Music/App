import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions, StackActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '..'
import type { StackNavigationOptions, TabNavigationOptions } from 'nitro-ui-navigation'
import navigationRef, { useStackScreenOptions } from '../navigation'
import { BaseStackOptions } from '../base-stack'
import { useTabScreenOptions } from '../Tabs'
import { getJellifyNavTheme } from '../../components/theme'
import useJellifyStore from '../../stores/auth'
import { useAppSettingsStore } from '../../stores/settings/app'
import { getFont } from '../../theme/fonts'
import { ThemeProvider } from '../../theme/ThemeProvider'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

function StackOptionsProbe({
	onOptions,
}: {
	onOptions: (options: StackNavigationOptions) => void
}) {
	onOptions(useStackScreenOptions())
	return null
}

function TabOptionsProbe({ onOptions }: { onOptions: (options: TabNavigationOptions) => void }) {
	onOptions(useTabScreenOptions())
	return null
}

function renderRoot() {
	return render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
})

describe('root navigation', () => {
	it('starts signed-out users on the login stack', async () => {
		useJellifyStore.getState().setUser(undefined)
		await renderRoot()
		await waitFor(() => expect(currentRouteName()).toBe('ServerAddress'))
	})

	it('gives the sign-in screen a chevron-only back button', async () => {
		useJellifyStore.getState().setUser(undefined)
		await renderRoot()
		await waitFor(() => expect(currentRouteName()).toBe('ServerAddress'))
		expect(navigationRef.getCurrentOptions()).toMatchObject({
			headerShown: false,
			title: 'Select Server',
		})
		navigationRef.dispatch(CommonActions.navigate('Login', { screen: 'ServerAuthentication' }))
		await waitFor(() => expect(currentRouteName()).toBe('ServerAuthentication'))
		expect(navigationRef.getCurrentOptions()).toMatchObject({
			title: 'Sign in',
			headerBackButtonDisplayMode: 'minimal',
		})
	})

	it('starts signed-in users on the home tab', async () => {
		useJellifyStore.getState().setUser(user)
		await renderRoot()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		expect(navigationRef.getRootState()?.routes.map((route) => route.name)).toEqual(['Tabs'])
	})

	it('switches tabs in upstream order and opens their stacks', async () => {
		useJellifyStore.getState().setUser(user)
		await renderRoot()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		const tabs = navigationRef.getRootState()?.routes[0]?.state
		expect(tabs?.routeNames).toEqual([
			'HomeTab',
			'LibraryTab',
			'SearchTab',
			'DiscoverTab',
			'SettingsTab',
		])
		const roots = {
			LibraryTab: 'LibraryScreen',
			SearchTab: 'SearchScreen',
			DiscoverTab: 'Discover',
			SettingsTab: 'Settings',
			HomeTab: 'HomeScreen',
		}
		for (const [tab, root] of Object.entries(roots)) {
			navigationRef.dispatch(CommonActions.navigate(tab))
			await waitFor(() => expect(currentRouteName()).toBe(root))
		}
	})

	it('pushes base stack screens through the ref from outside React', async () => {
		useJellifyStore.getState().setUser(user)
		await renderRoot()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.dispatch(StackActions.push('Artist', { artist: { Name: 'Artist' } }))
		await waitFor(() => expect(currentRouteName()).toBe('Artist'))
		navigationRef.dispatch(StackActions.push('Album', { album: { Name: 'Album' } }))
		await waitFor(() => expect(currentRouteName()).toBe('Album'))
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Artist'))
	})

	it('centres header titles and hides Artist, Album and Playlist titles', async () => {
		useAppSettingsStore.getState().setFontFamily('figtree')
		let stackScreenOptions: StackNavigationOptions = {}
		// useFont reads the family from DorishaProvider, which follows the app settings store.
		await render(
			<ThemeProvider>
				<StackOptionsProbe onOptions={(options) => (stackScreenOptions = options)} />
			</ThemeProvider>,
		)
		expect(stackScreenOptions.headerTitleAlign).toBe('center')
		expect(stackScreenOptions.headerTitleStyle?.font).toBe(getFont('figtree', 600))
		expect(stackScreenOptions.headerBackTitleStyle?.font).toBe(getFont('figtree', 600))
		useAppSettingsStore.getState().setFontFamily('allo')
		const theme = getJellifyNavTheme('haze', 'dark')
		const key = 'route'
		const colors = [
			BaseStackOptions.Artist({
				route: { key, name: 'Artist', params: { artist: {} } },
				theme,
			}),
			BaseStackOptions.Album({
				route: { key, name: 'Album', params: { album: {} } },
				theme,
			}),
			BaseStackOptions.Playlist({
				route: { key, name: 'Playlist', params: { playlist: {} } },
				theme,
			}),
		].map((options) => options.headerTitleStyle.color)
		expect(colors).toEqual([
			theme.colors.background,
			theme.colors.background,
			theme.colors.background,
		])
	})

	it('labels the tabs with the font chosen in Appearance settings', async () => {
		let tabScreenOptions: TabNavigationOptions = {}
		const probe = (
			<ThemeProvider>
				<TabOptionsProbe onOptions={(options) => (tabScreenOptions = options)} />
			</ThemeProvider>
		)
		useAppSettingsStore.getState().setFontFamily('figtree')
		await render(probe)
		expect(tabScreenOptions.tabBarLabelStyle?.font).toBe(getFont('figtree', 500))
		useAppSettingsStore.getState().setFontFamily('allo')
		await waitFor(() =>
			expect(tabScreenOptions.tabBarLabelStyle?.font).toBe(getFont('allo', 500)),
		)
	})

	it('opens and closes root sheets', async () => {
		useJellifyStore.getState().setUser(user)
		await renderRoot()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.navigate('PrivacyPolicy')
		await waitFor(() => expect(currentRouteName()).toBe('PrivacyPolicy'))
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	})
})
