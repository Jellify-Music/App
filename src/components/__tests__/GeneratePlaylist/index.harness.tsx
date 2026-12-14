import { useEffect } from 'react'
import { afterEach, describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toast } from 'nitro-ui-toasts'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import useJellifyStore from '../../../stores/auth'
import { useGeneratePlaylistWithAudioMuseAI } from '../../../api/mutations/audiomuse-ai'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
})

describe('GeneratePlaylist', () => {
	it('opens from the Library stack and goes back on cancel navigation', async () => {
		useJellifyStore.getState().setUser(user)
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		navigationRef.dispatch(CommonActions.navigate('GeneratePlaylist'))
		await waitFor(() => expect(currentRouteName()).toBe('GeneratePlaylist'))
		expect(navigationRef.getCurrentRoute()?.params).toBeUndefined()
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	})

	it('shows the failure toast when generating without an api', async () => {
		useJellifyStore.getState().setServer(undefined)
		const shown: (string | undefined)[] = []
		const show = spyOn(toast, 'show').mockImplementation((options) => {
			shown.push(options.title)
			return 'toast-1'
		})
		const state: { error?: boolean } = {}

		function Probe() {
			const generate = useGeneratePlaylistWithAudioMuseAI()
			useEffect(() => {
				generate.mutate('Songs for a rainy afternoon')
			}, [])
			state.error = generate.isError
			return null
		}

		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Probe />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(state.error).toBe(true))
		await waitFor(() => expect(shown).toContain('Failed to generate playlist'))
		show.mockRestore()
	})
})
