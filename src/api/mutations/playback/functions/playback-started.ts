import { PlayMethod, SessionApi } from '@jellyfin/sdk/lib/generated-client'
import { convertSecondsToRunTimeTicks } from '../../../../utils/mapping/ticks-to-seconds'
import { getApi } from '../../../../stores/auth/utils'
import type { TrackItem } from 'nitro-ui-player'
import type { TrackExtraPayload } from '../../../../types/JellifyTrack'
import { captureError } from '../../../../utils/logging'
import LoggingContext from '../../../../utils/logging/enums'
import { getTrackMediaSourceInfo } from '../../../../utils/mapping/track-extra-payload'
import { restoreHeldFavorite } from '../../favorite/utils/now-playing-guard'

export default async function reportPlaybackStarted(
	track: TrackItem,
	position?: number | undefined,
) {
	const api = getApi()

	if (!api) return Promise.reject('API instance not set')

	const { sessionId } = track.extraPayload as TrackExtraPayload

	// Get the device profile to determine the play method
	const mediaSourceInfo = getTrackMediaSourceInfo(track)

	const sessionApi = new SessionApi(api.configuration, api.basePath, api.axiosInstance)

	try {
		await sessionApi.reportPlaybackStart({
			playbackStartInfo: {
				PlaySessionId: sessionId,
				ItemId: track.id,
				PositionTicks: position ? convertSecondsToRunTimeTicks(position) : 0,
				PlayMethod: mediaSourceInfo?.TranscodingUrl
					? PlayMethod.Transcode
					: PlayMethod.DirectPlay,
			},
		})
	} catch (error) {
		captureError(error, LoggingContext.PlaybackReporting, 'Unable to report playback started')
	}
	await restoreHeldFavorite(track.id)
}
