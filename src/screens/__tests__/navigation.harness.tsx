import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions, StackActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '..'
import navigationRef from '../navigation'
import useJellifyStore from '../../stores/auth'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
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
			LibraryTab: 'Artists',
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
