import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import ArtistTracklist from './tracklist'
import { useArtistFavoriteTracks } from './queries'

/** The user's favorite tracks by an artist, most played first. */
export default function ArtistFavorites({ artist }: { artist: BaseItemDto }) {
	const { t } = useTranslation()

	const { data, isPending, refetch } = useArtistFavoriteTracks(artist.Id!)

	return (
		<ArtistTracklist
			artist={artist}
			title={t('artist.sections.favoriteTracks')}
			tracks={data}
			isPending={isPending}
			refetch={refetch}
			testIDPrefix='favorite-track'
		/>
	)
}
