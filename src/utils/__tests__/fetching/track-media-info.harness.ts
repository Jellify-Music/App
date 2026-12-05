import { describe, expect, it } from 'nitro-ui-harness'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import { JellyfinInfo } from '../../../api/info'
import authenticateUserByName from '../../../api/mutations/authentication/utils'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import useJellifyStore from '../../../stores/auth'
import { mapDtosToTracks } from '../../mapping/item-to-track'
import resolveTrackUrls from '../../fetching/track-media-info'

const SERVER = 'https://jellyfin.jellify.app'

describe('resolveTrackUrls against the hosted server', () => {
	it('resolves a stream URL the server accepts', async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const auth = await authenticateUserByName(api, 'jerry', '')
		useJellifyStore.setState({
			server: { url: SERVER, address: SERVER },
			user: { id: auth.User!.Id!, name: 'jerry', accessToken: auth.AccessToken! },
		})
		const authed = JellyfinInfo.createApi(SERVER, auth.AccessToken!, AXIOS_INSTANCE)
		const { data } = await getLibraryApi(authed).getItems({
			userId: auth.User!.Id!,
			includeItemTypes: [BaseItemKind.Audio],
			recursive: true,
			limit: 1,
		})
		const [track] = mapDtosToTracks(data.Items ?? [], [])
		expect(track!.url).toBe('')

		const [resolved] = await resolveTrackUrls([track!], 'stream')

		expect(resolved!.url.startsWith(SERVER)).toBe(true)
		const headers = (resolved!.extraPayload as { headers?: Record<string, string> }).headers
		const response = await fetch(resolved!.url, {
			headers: { ...headers, Range: 'bytes=0-1023' },
		})
		expect(response.status === 200 || response.status === 206).toBe(true)
	})
})
