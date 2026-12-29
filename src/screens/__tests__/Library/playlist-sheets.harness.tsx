import { afterEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Alert } from 'app-alert'
import Root from '../..'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { getApi } from '../../../stores/auth/utils'
import { useConfirmDeletePlaylist } from '../../../api/mutations/playlist'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openLibrary() {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('LibraryScreen'))
}

let confirm: ReturnType<typeof useConfirmDeletePlaylist>

function ConfirmProbe() {
	confirm = useConfirmDeletePlaylist()
	return null
}

async function renderConfirm() {
	useJellifyStore.getState().setUser(user)
	useJellifyStore.getState().setServer({
		url: 'http://127.0.0.1:8096',
		address: '127.0.0.1:8096',
		publicSystemInfo: {},
	})
	const { defaults } = getApi()!.axiosInstance
	const adapter = defaults.adapter
	const deletes: string[] = []
	defaults.adapter = async (config) => {
		if (config.method === 'delete') deletes.push(new URL(config.url!, config.baseURL).pathname)
		return { data: undefined, status: 204, statusText: '', headers: {}, config }
	}
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<ConfirmProbe />
		</QueryClientProvider>,
	)
	return {
		deletes,
		onDelete: fn(),
		restore: () => {
			defaults.adapter = adapter
			useJellifyStore.setState({ server: undefined })
		},
	}
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
})

describe('playlist sheets', () => {
	it('opens the Create Playlist sheet and dismisses it', async () => {
		await openLibrary()
		navigationRef.dispatch(CommonActions.navigate('AddPlaylist'))
		await waitFor(() => expect(currentRouteName()).toBe('AddPlaylist'))
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('LibraryScreen'))
	})

	it('asks before deleting a playlist and does nothing on cancel', async () => {
		const { deletes, onDelete, restore } = await renderConfirm()

		confirm({ Id: 'p1', Name: 'Road trip' }, onDelete)
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false))

		expect(deletes).toEqual([])
		expect(onDelete).not.toHaveBeenCalled()
		restore()
	})

	it('deletes the playlist on confirm, then calls onDelete', async () => {
		const { deletes, onDelete, restore } = await renderConfirm()

		confirm({ Id: 'p1', Name: 'Road trip' }, onDelete)
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(1)

		await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1))
		expect(deletes).toEqual(['/Items/p1'])
		restore()
	})
})
