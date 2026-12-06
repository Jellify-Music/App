import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../index'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { LibrariesQueryKey } from '../../../api/queries/libraries/keys'
import { PublicServerInfoQueryKey } from '../../../api/queries/public-server-info/keys'
import { ServerPluginsQueryKey } from '../../../api/queries/plugins/keys'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'
import {
	hasPress,
	hasTestID,
	hasText,
	press,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const musicLibraries = [
	{ Id: 'music-a', Name: 'Music', CollectionType: 'music' },
	{ Id: 'music-b', Name: 'Audiobooks', CollectionType: 'music' },
]

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

interface OpenOptions {
	url: string
	library?: JellifyLibrary
	plugins?: { Name: string }[]
	publicInfo?: { Id: string; ServerName: string; Version: string }
}

async function openAccount({ url, library, plugins = [], publicInfo }: OpenOptions) {
	recordPresses()
	const info = publicInfo ?? { Id: 'server-id', ServerName: 'Test Jelly', Version: '10.10.7' }
	useJellifyStore.getState().setServer({
		url,
		address: url.replace(/^https?:\/\//, ''),
		publicSystemInfo: info,
	})
	useJellifyStore.getState().setUser(user)
	useJellifyStore.getState().setLibrary(library)
	const screenQueryClient = new QueryClient()
	screenQueryClient.setQueryData(LibrariesQueryKey(undefined, user), musicLibraries)
	screenQueryClient.setQueryData(PublicServerInfoQueryKey({ url, address: '' }), info)
	screenQueryClient.setQueryData(ServerPluginsQueryKey(info), plugins)
	await render(
		<QueryClientProvider client={screenQueryClient}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	await waitFor(() => expect(hasTestID('settings-profile-card')).toBe(true))
	pressTestID('settings-profile-card')
	await waitFor(() => expect(currentRouteName()).toBe('Account'))
	await waitFor(() => expect(hasTestID('settings-screen-account')).toBe(true))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setLibrary(undefined)
	useJellifyStore.getState().setUser(undefined)
	useJellifyStore.getState().setServer(undefined)
})

describe('Account screen', () => {
	it('shows the profile, all libraries and the secure server with AudioMuse', async () => {
		await openAccount({
			url: 'https://music.example.com',
			plugins: [{ Name: 'AudioMuse AI' }],
		})

		for (const text of [
			'demo',
			'Jellyfin User',
			'Music Library',
			'All Libraries',
			'Current library',
			'Change',
			'Server',
			'Test Jelly',
			'https://music.example.com',
			'Version',
			'10.10.7',
			'Connection',
			'Secure (HTTPS)',
			'Detected',
			'AudioMuse AI',
		]) {
			await waitFor(() => expect(hasText(text)).toBe(true))
		}
		expect(hasText('Insecure (HTTP)')).toBe(false)
	})

	it('shows the selected library and an insecure server without AudioMuse', async () => {
		await openAccount({
			url: 'http://music.example.com',
			library: { musicLibraryId: 'music-b', musicLibraryName: 'Audiobooks' },
		})

		await waitFor(() => expect(hasText('Audiobooks')).toBe(true))
		await waitFor(() => expect(hasText('Insecure (HTTP)')).toBe(true))
		expect(hasText('All Libraries')).toBe(false)
		expect(hasText('Secure (HTTPS)')).toBe(false)
		expect(hasText('Detected')).toBe(false)
	})

	it('falls back to unknown values without user, server info or library name', async () => {
		await openAccount({
			url: 'http://music.example.com',
			library: { musicLibraryId: 'music-b' } as JellifyLibrary,
		})
		useJellifyStore.getState().setUser(undefined)

		await waitFor(() => expect(hasText('Unknown User')).toBe(true))
		await waitFor(() => expect(hasText('Unknown Library')).toBe(true))
	})

	it('opens library selection from Change', async () => {
		await openAccount({ url: 'https://music.example.com' })
		await waitFor(() => expect(hasTestID('account-change-library-button')).toBe(true))
		expect(hasPress('Change')).toBe(true)

		pressTestID('account-change-library-button')

		await waitFor(() => expect(currentRouteName()).toBe('LibrarySelection'))
		await waitFor(() => expect(hasTestID('library_selection_screen')).toBe(true))
		press('Cancel')
		await waitFor(() => expect(currentRouteName()).toBe('Account'))
	})
})
