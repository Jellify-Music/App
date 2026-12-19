import { afterAll, beforeAll, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClientProvider } from '@tanstack/react-query'
import { DownloadManager } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import { queryClient } from '../../../api/client'
import useJellifyStore from '../../../stores/auth'
import { storage } from '../../../constants/storage'
import { configureDownloadManager } from '../../../services/storage'
import useDownloads, { useIsDownloaded } from '../../downloads'
import useDownloadTracks, { useDeleteDownloads } from '../../downloads/mutations'
import { findFixtureTrackId } from '../../../__tests__/support/fixture-items'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
/** Looked up by name in `beforeAll`: fixture ids depend on where the fixture lives. */
let FIXTURE_TRACK_ID = ''
const SERVER = `http://${ADDRESS}`

describe('downloads data layer against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	let track: BaseItemDto

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		const accessToken = data.AccessToken!
		const userId = data.User!.Id!
		FIXTURE_TRACK_ID = await findFixtureTrackId({ server: SERVER, userId, accessToken })
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const items = (await fetch(
			`${SERVER}/Items?userId=${userId}&Ids=${FIXTURE_TRACK_ID}&Fields=MediaSources`,
			{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
		).then((response) => response.json())) as unknown as { Items: BaseItemDto[] }
		track = items.Items[0]

		configureDownloadManager()
		if (await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID))
			await DownloadManager.deleteDownloadedTrack(FIXTURE_TRACK_ID)
		queryClient.clear()
	})

	afterAll(async () => {
		await DownloadManager.deleteDownloadedTrack(FIXTURE_TRACK_ID).catch(() => undefined)
		queryClient.clear()
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('downloads a track, reports it as downloaded, then deletes it', async () => {
		let isDownloaded = false
		let count = 0
		let download: ReturnType<typeof useDownloadTracks> | undefined
		let remove: ReturnType<typeof useDeleteDownloads> | undefined

		function Probe() {
			isDownloaded = useIsDownloaded(FIXTURE_TRACK_ID)
			count = useDownloads().data?.length ?? 0
			download = useDownloadTracks()
			remove = useDeleteDownloads()
			return null
		}

		await render(
			<QueryClientProvider client={queryClient}>
				<Probe />
			</QueryClientProvider>,
		)
		expect(track.Name).toBe('Distant Oceans')
		await waitFor(() => expect(remove).toBeDefined())
		expect(isDownloaded).toBe(false)

		download!.mutate([track])
		await waitFor(() => expect(isDownloaded).toBe(true), { timeout: 60000 })
		expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(true)
		const downloadedCount = count

		download!.mutate([track])
		await waitFor(() => expect(download!.isPending).toBe(false))
		expect(count).toBe(downloadedCount)

		await remove!.mutateAsync([FIXTURE_TRACK_ID])
		await waitFor(() => expect(isDownloaded).toBe(false))
		expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(false)
	}, 120_000)
})
