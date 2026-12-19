import { afterAll, beforeAll, describe, expect, it, waitFor } from 'nitro-ui-harness'
import { TrackPlayer, type TrackItem } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../../api/info'
import { queryClient } from '../../../../api/client'
import useJellifyStore from '../../../../stores/auth'
import { storage } from '../../../../constants/storage'
import { usePlayerQueueStore } from '../../../../stores/player/queue'
import { onChangeTrack } from '../../../player/utils/event-handlers'
import { restoreUserDataLater } from '../../../../__tests__/support/fixture-writes'
import {
	onNotificationButtonPress,
	syncFavoriteButton,
} from '../../../player/utils/favorite-button'
import { findFixtureTrackId } from '../../../../__tests__/support/fixture-items'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
/** Looked up by name in `beforeAll`: fixture ids depend on where the fixture lives. */
let FIXTURE_TRACK_ID = ''
const SERVER = `http://${ADDRESS}`

describe('favorite button in the media controls against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	const original = TrackPlayer.setNotificationButtonState
	const states: Array<Parameters<typeof original>[0]> = []
	let userId = ''
	let accessToken = ''
	let track: BaseItemDto
	let item: TrackItem

	const authorization = () => `MediaBrowser Token="${accessToken}"`
	const isFavorite = async () =>
		(
			(await fetch(`${SERVER}/Users/${userId}/Items/${track.Id}`, {
				headers: { Authorization: authorization() },
			}).then((response) => response.json())) as unknown as {
				UserData?: { IsFavorite?: boolean }
			}
		).UserData?.IsFavorite ?? false
	const setServerFavorite = (favorite: boolean) =>
		fetch(`${SERVER}/Users/${userId}/FavoriteItems/${track.Id}`, {
			method: favorite ? 'POST' : 'DELETE',
			headers: { Authorization: authorization() },
		})
	const lastState = () => states[states.length - 1]

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		userId = data.User!.Id!
		FIXTURE_TRACK_ID = await findFixtureTrackId({ server: SERVER, userId, accessToken })
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const items = (await fetch(
			`${SERVER}/Items?userId=${userId}&Ids=${FIXTURE_TRACK_ID}&Fields=MediaSources`,
			{ headers: { Authorization: authorization() } },
		).then((response) => response.json())) as unknown as { Items: BaseItemDto[] }
		track = items.Items[0]
		item = {
			id: track.Id!,
			extraPayload: { item: JSON.stringify(track) },
		} as unknown as TrackItem
		await restoreUserDataLater({ server: SERVER, userId, accessToken }, [track.Id!])
		await setServerFavorite(false)

		Object.defineProperty(TrackPlayer, 'setNotificationButtonState', {
			configurable: true,
			writable: true,
			value: (state: Parameters<typeof original>[0]) => {
				states.push(state)
				return original.call(TrackPlayer, state)
			},
		})
	})

	afterAll(async () => {
		Object.defineProperty(TrackPlayer, 'setNotificationButtonState', {
			configurable: true,
			writable: true,
			value: original,
		})
		await TrackPlayer.pause()
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		usePlayerQueueStore.setState(initialQueue, true)
		queryClient.clear()
	})

	it('shows the button inactive for a track that is not a favorite', async () => {
		queryClient.clear()
		await syncFavoriteButton(item)

		expect(lastState()).toEqual({
			buttonId: 'favorite',
			trackIds: [track.Id!],
			isActive: false,
		})
	})

	it('shows the button active for a favorite track after the cache expires', async () => {
		await setServerFavorite(true)
		queryClient.clear()
		await syncFavoriteButton(item)

		expect(lastState()).toEqual({ buttonId: 'favorite', trackIds: [track.Id!], isActive: true })
	})

	it('syncs the button when the playing track changes', async () => {
		states.length = 0
		queryClient.clear()

		await onChangeTrack(item)

		await waitFor(
			async () =>
				expect(lastState()).toEqual({
					buttonId: 'favorite',
					trackIds: [track.Id!],
					isActive: true,
				}),
			{ timeout: 15000 },
		)
	}, 30_000)

	it('favorites the track on the server when the button is pressed', async () => {
		await setServerFavorite(false)

		await onNotificationButtonPress('favorite', item, { isActive: true })

		expect(await isFavorite()).toBe(true)
		await onNotificationButtonPress('favorite', item, { isActive: false })
		expect(await isFavorite()).toBe(false)
	})

	it('ignores other buttons and presses without a state', async () => {
		await onNotificationButtonPress('other', item, { isActive: true })
		await onNotificationButtonPress('favorite', item, {})

		expect(await isFavorite()).toBe(false)
	})

	it('switches the button back when the server refuses the change', async () => {
		const { server, user } = useJellifyStore.getState()
		states.length = 0
		useJellifyStore.setState({
			server: { url: 'http://127.0.0.1:1', address: '127.0.0.1:1' },
			user: user && { ...user, accessToken: 'invalid' },
		})

		await onNotificationButtonPress('favorite', item, { isActive: true })

		useJellifyStore.setState({ server })
		expect(lastState()).toEqual({
			buttonId: 'favorite',
			trackIds: [track.Id!],
			isActive: false,
		})
		expect(await isFavorite()).toBe(false)
	}, 60_000)
})
