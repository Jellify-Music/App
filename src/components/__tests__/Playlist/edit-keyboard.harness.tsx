import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { Platform } from 'nitro-ui-core'
import {
	GestureRecognizerState,
	Keyboard,
	useKeyboardInset,
	type TapGestureRecognizer,
} from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import { JellyfinInfo } from '../../../api/info'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { storage } from '../../../constants/storage'
import useJellifyStore from '../../../stores/auth'
import { PlaylistContext, type usePlaylistContext } from '../../../providers/Playlist'
import { lastTextInput } from '../../../__tests__/support/text-inputs'
import {
	pressedView,
	propsOfType,
	propsOfViews,
	recognizerOfIcon,
	recordPresses,
	stopRecordingPresses,
	viewOfProps,
} from '../../../__tests__/support/press'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
const SCRATCH_NAME = 'Scratch 568 edit keyboard'
const TRACK_COUNT = 3

let keyboard = 0

function KeyboardProbe() {
	keyboard = useKeyboardInset()
	return null
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function settledKeyboard() {
	let previous = -1
	while (previous !== keyboard) {
		previous = keyboard
		await wait(300)
	}
	return keyboard
}

const context = () =>
	(propsOfType(PlaylistContext).at(-1) as { value: ReturnType<typeof usePlaylistContext> })?.value

function tapRemove() {
	const recognizer = recognizerOfIcon('minus-circle-outline')
	const tap = recognizer as unknown as Partial<TapGestureRecognizer>
	if (tap.onTap) {
		const props = propsOfViews().findLast(
			(props) => (props.gestureRecognizers as unknown[] | undefined)?.[0] === recognizer,
		)
		tap.onTap(tap as TapGestureRecognizer, viewOfProps(props!)!)
		return
	}
	const view = pressedView()
	recognizer.onLongPress({ state: GestureRecognizerState.Began, numberOfTouches: 1 }, view)
	recognizer.onLongPress({ state: GestureRecognizerState.Ended, numberOfTouches: 1 }, view)
}

describe('Playlist edit mode with the name keyboard open', () => {
	const previous = storage.getString('jellify-context-storage')
	let accessToken = ''
	let playlist: BaseItemDto

	const call = async (path: string, init: RequestInit = {}) =>
		fetch(`${SERVER}${path}`, {
			...init,
			headers: {
				Authorization: `MediaBrowser Token="${accessToken}"`,
				'Content-Type': 'application/json',
			},
		})

	const currentRouteName = () =>
		navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		const userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		queryClient.clear()

		const audio = (await (
			await call(
				`/Users/${userId}/Items?IncludeItemTypes=Audio&Recursive=true&Limit=${TRACK_COUNT}`,
			)
		).json()) as { Items: BaseItemDto[] }
		const created = (await (
			await call('/Playlists', {
				method: 'POST',
				body: JSON.stringify({
					Name: SCRATCH_NAME,
					Ids: audio.Items.map(({ Id }) => Id),
					UserId: userId,
					MediaType: 'Audio',
				}),
			})
		).json()) as { Id: string }
		playlist = { Id: created.Id, Name: SCRATCH_NAME, Type: 'Playlist' }
	})

	afterEach(async () => {
		context()?.onCancelEditing()
		lastTextInput()?.blur()
		stopRecordingPresses()
		queryClient.clear()
		if ((await settledKeyboard()) > 0) await Keyboard.dismiss().catch(() => {})
	})

	afterAll(async () => {
		if (playlist?.Id) await call(`/Items/${playlist.Id}`, { method: 'DELETE' })
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('closes the keyboard on the first tap on remove and removes the track on the second', async () => {
		recordPresses()
		await render(
			<QueryClientProvider client={queryClient}>
				<Root />
				<KeyboardProbe />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 10000 })
		navigationRef.dispatch(CommonActions.navigate('Playlist', { playlist, canEdit: true }))
		await waitFor(() => expect(context()?.playlistTracks).toHaveLength(TRACK_COUNT), {
			timeout: 15000,
		})
		context()!.setEditing(true)
		await waitFor(() => expect(context()!.editing).toBe(true))
		await waitFor(() => expect(() => recognizerOfIcon('minus-circle-outline')).not.toThrow())
		await waitFor(() => expect(lastTextInput()).toBeDefined())
		const input = lastTextInput()!
		await waitFor(() => expect(input.focus()).toBe(true))
		await waitFor(() => expect(input.isFocused).toBe(true))
		await waitFor(() => expect(keyboard).toBeGreaterThan(0), { timeout: 10000 }).catch(() => {})
		const softKeyboard = (await settledKeyboard()) > 0

		tapRemove()

		if (softKeyboard) {
			await waitFor(() => expect(keyboard).toBe(0), { timeout: 10000 })
			expect(input.isFocused).toBe(false)
			expect(context()!.playlistTracks).toHaveLength(TRACK_COUNT)
			tapRemove()
		}
		await waitFor(() => expect(context()!.playlistTracks).toHaveLength(TRACK_COUNT - 1))
	}, 60000)
})
