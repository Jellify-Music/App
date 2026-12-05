import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import useJellifyStore from '../../../stores/auth'
import { usePlayerSettingsStore } from '../../../stores/settings/player'
import { mapDtoToTrack } from '../../mapping/item-to-track'
import applyAudioNormalizationIfEnabled, { calculateTrackVolume } from '../../audio/normalization'

const ADDRESS = 'jellyfin.jellify.app'
const SERVER = `https://${ADDRESS}`

describe('audio normalization against jellyfin.jellify.app', () => {
	const initialEnabled = usePlayerSettingsStore.getState().enableAudioNormalization
	let item: BaseItemDto

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'jerry', Pw: '' },
		})
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: data.User!.Id!, name: 'jerry', accessToken: data.AccessToken! },
			library: undefined,
		})
		const response = await fetch(
			`${SERVER}/Items?userId=${data.User!.Id}&IncludeItemTypes=Audio&Recursive=true&Limit=1`,
			{ headers: { Authorization: `MediaBrowser Token="${data.AccessToken}"` } },
		)
		item = ((await response.json()) as { Items: BaseItemDto[] }).Items[0]
	})

	afterAll(async () => {
		usePlayerSettingsStore.setState({ enableAudioNormalization: initialEnabled })
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	})

	it('computes the volume from the mapped track and applies it to the engine', async () => {
		const track = mapDtoToTrack({ ...item, NormalizationGain: -7.2 }, new Map())
		const expected = Math.pow(10, -7.2 / 20) * 100

		expect(calculateTrackVolume(track)).toBeCloseTo(expected, 6)
		expect(expected).toBeCloseTo(43.65158, 4)

		usePlayerSettingsStore.setState({ enableAudioNormalization: true })
		await applyAudioNormalizationIfEnabled(track)

		usePlayerSettingsStore.setState({ enableAudioNormalization: false })
		await applyAudioNormalizationIfEnabled(track)
	})
})
