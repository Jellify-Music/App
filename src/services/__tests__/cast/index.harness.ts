import { afterAll, beforeAll, describe, expect, fn, it } from 'nitro-ui-harness'
import { Cast, type TrackItem } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import { queryClient } from '../../../api/client'
import { MediaInfoQuery } from '../../../api/queries/media/queries'
import resolveTrackUrls from '../../../utils/fetching/track-media-info'
import { CAST_DEVICE_PROFILE } from '../../../utils/audio/device-profiles'
import useJellifyStore from '../../../stores/auth'
import registerCast from '../../cast'
import { updateCastTrackMediaInfo } from '../../cast/utils/track-media-info'
import { findFixtureTrackId } from '../../../__tests__/support/fixture-items'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const trackFor = (id: string): TrackItem => ({
	id,
	title: 'Cast',
	artist: 'Artist',
	album: 'Album',
	duration: 1,
	url: '',
	extraPayload: { item: JSON.stringify({ Id: id }) },
})

/** A fixture track, looked up by name once signed in: fixture ids depend on where the fixture lives. */
let TRACK_ID = 'cast-track'
let track = trackFor(TRACK_ID)

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('Google Cast without a receiver', () => {
	it('reports no session', () => {
		expect(Cast.isCasting()).toBe(false)
		expect(['no_devices_available', 'not_connected']).toContain(Cast.getCastState())
		expect(Cast.getCastDeviceName()).toBeNull()
	})

	it('ignores Cast URLs outside a session', async () => {
		await expect(
			Cast.setCastUrls({ [TRACK_ID]: `${SERVER}/Audio/${TRACK_ID}/stream` }),
		).resolves.toBeUndefined()
		await expect(Cast.setCastUrls({})).resolves.toBeUndefined()
	})

	it('never asks for Cast URLs while not casting', async () => {
		const needCastUrls = fn((_tracks: TrackItem[]) => {})
		Cast.onTracksNeedCastUrls(needCastUrls)
		try {
			await sleep(6000)
			expect(needCastUrls).not.toHaveBeenCalled()
		} finally {
			registerCast()
		}
	}, 10_000)
})

describe('Cast URL resolution against the local fixture server', () => {
	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: data.User!.Id!, name: 'demo', accessToken: data.AccessToken! },
			library: undefined,
		})
		TRACK_ID = await findFixtureTrackId({
			server: SERVER,
			userId: data.User!.Id!,
			accessToken: data.AccessToken!,
		})
		track = trackFor(TRACK_ID)
	})

	afterAll(async () => {
		queryClient.clear()
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('resolves Cast URLs with the Cast device profile', async () => {
		await updateCastTrackMediaInfo([track])

		const { queryKey } = MediaInfoQuery(TRACK_ID, 'cast')
		expect(queryKey[2]).toBe(CAST_DEVICE_PROFILE.Id)
		expect(queryClient.getQueryData(queryKey)).toBeDefined()
	})

	it('builds a URL the receiver can fetch with only the api_key', async () => {
		const [resolved] = await resolveTrackUrls([track], 'cast')
		const url = resolved!.url
		expect(url.toLowerCase().startsWith(`${SERVER}/audio/${TRACK_ID}/`)).toBe(true)

		const accessToken = useJellifyStore.getState().user!.accessToken
		const keyed = /[?&](api_key|ApiKey)=/.test(url)
			? url
			: `${url}${url.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(accessToken)}`
		const response = await fetch(keyed, { headers: { Range: 'bytes=0-1' } })
		expect([200, 206]).toContain(response.status)
	})

	it('settles when an item is unknown', async () => {
		const missing = { ...track, id: '00000000000000000000000000000000' }

		await expect(updateCastTrackMediaInfo([missing])).resolves.toBeUndefined()
	}, 20_000)
})
