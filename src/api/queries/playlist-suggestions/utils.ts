import {
	AlchemyItemType,
	AlchemyOperation,
	getAudioMuseApi,
} from '@jellify-music/audiomuse-ai-jellyfin-sdk'
import {
	type BaseItemDto,
	BaseItemKind,
	ItemFields,
} from '@jellyfin/sdk/lib/generated-client/models'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
import { ApiNotAvailableError } from '../../../types/errors'
import { getApi, getUser } from '../../../stores/auth/utils'

/** More than are shown, so that adding one can bring in the next without another request */
const SUGGESTION_POOL_SIZE = 50

/**
 * Asks AudioMuse AI for tracks that sound like the ones in a playlist
 *
 * The results are sampled, so each call returns a different selection, and they
 * can include tracks that are already in the playlist
 *
 * @param playlistId The ID of the playlist to get suggestions for
 * @param signal Optional AbortSignal to cancel the request
 * @returns The suggested tracks, in the order AudioMuse AI ranked them
 */
export async function fetchPlaylistSuggestions(
	playlistId: string,
	signal?: AbortSignal,
): Promise<BaseItemDto[]> {
	const api = getApi()
	const user = getUser()

	if (!api || !user) throw new ApiNotAvailableError()

	const { data } = await getAudioMuseApi(api).alchemy(
		{
			items: [{ id: playlistId, type: AlchemyItemType.Playlist, op: AlchemyOperation.Add }],
			n: SUGGESTION_POOL_SIZE,
		},
		{ signal },
	)

	const ids = data.results.map(({ item_id }) => item_id)

	if (ids.length === 0) return []

	const {
		data: { Items },
	} = await getLibraryApi(api).getItems(
		{
			ids,
			userId: user.id,
			includeItemTypes: [BaseItemKind.Audio],
			fields: [
				ItemFields.MediaSources,
				ItemFields.ParentId,
				ItemFields.Path,
				ItemFields.SortName,
			],
			enableUserData: true,
		},
		{ signal },
	)

	const tracks = new Map(Items?.map((track) => [track.Id, track]))

	return ids.flatMap((id) => tracks.get(id) ?? [])
}
