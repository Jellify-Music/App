import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import ArtistTracklist from './tracklist'
import { useArtistPopularTracks } from '../../api/queries/better-jellify'

/** The artist's popular tracks in the library, most popular first. */
export default function ArtistPopular({ artist }: { artist: BaseItemDto }) {
	const { t } = useTranslation()

	const { data, isPending, refetch } = useArtistPopularTracks(artist.Id!)

	return (
		<ArtistTracklist
			artist={artist}
			title={t('artist.sections.popular')}
			tracks={data}
			isPending={isPending}
			refetch={refetch}
			testIDPrefix='popular-track'
		/>
	)
}
