import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { ThemeKey } from '../../../../theme/resolve'

export function getTrackTextColor({
	isPlaying,
	isOffline,
	isDownloaded,
}: {
	isPlaying: boolean
	isOffline: boolean
	isDownloaded: boolean
}): ThemeKey | undefined {
	return isPlaying ? 'primary' : isOffline ? (isDownloaded ? undefined : 'neutral') : undefined
}

export function getTrackSubtitle(
	track: BaseItemDto,
	{
		sortingByAlbum,
		sortingByReleasedDate,
		sortingByPlayCount,
	}: {
		sortingByAlbum?: boolean | undefined
		sortingByReleasedDate?: boolean | undefined
		sortingByPlayCount?: boolean | undefined
	},
): string {
	return (
		(sortingByAlbum
			? track.Album
			: sortingByReleasedDate
				? `${track.ProductionYear?.toString()} • ${track.ArtistItems?.map((artist) => artist.Name).join(' • ')}`
				: sortingByPlayCount
					? `${track.UserData?.PlayCount?.toString()} • ${track.ArtistItems?.map((artist) => artist.Name).join(' • ')}`
					: track.ArtistItems?.map((artist) => artist.Name).join(' • ')) ?? ''
	)
}
