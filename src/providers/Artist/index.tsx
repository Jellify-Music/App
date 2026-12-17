import fetchSimilarArtists from '../../api/queries/suggestions/utils/similar'
import { QueryKeys } from '../../enums/query-keys'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useQuery } from '@tanstack/react-query'
import { createContext, type ReactNode, use } from 'react'
import { isUndefined } from 'lodash'
import { useArtistAlbums, useArtistFeaturedOn } from '../../api/queries/artist'
import { useArtistTracks } from '../../api/queries/track'
import { getUser } from '../../stores/auth/utils'
import { QueryAges } from '../../constants/durations'

interface ArtistContext {
	fetchingAlbums: boolean
	fetchingFeaturedOn: boolean
	fetchingSimilarArtists: boolean
	refresh: () => void
	albums: BaseItemDto[] | undefined
	featuredOn: BaseItemDto[] | undefined
	similarArtists: BaseItemDto[] | undefined
	artist: BaseItemDto
}

const ArtistContext = createContext<ArtistContext>({
	fetchingAlbums: false,
	fetchingFeaturedOn: false,
	fetchingSimilarArtists: false,
	artist: {},
	albums: [],
	featuredOn: [],
	similarArtists: [],
	refresh: () => {},
})

export const ArtistProvider = ({
	artist,
	children,
}: {
	artist: BaseItemDto
	children: ReactNode
}) => {
	const user = getUser()

	const {
		data: albums,
		refetch: refetchAlbums,
		isPending: fetchingAlbums,
	} = useArtistAlbums(artist)

	const {
		data: featuredOn,
		refetch: refetchFeaturedOn,
		isPending: fetchingFeaturedOn,
	} = useArtistFeaturedOn(artist)

	const {
		data: similarArtists,
		refetch: refetchSimilar,
		isPending: fetchingSimilarArtists,
	} = useQuery({
		queryKey: [QueryKeys.SimilarItems, artist.Id],
		queryFn: () => fetchSimilarArtists(user, artist.Id!),
		enabled: !isUndefined(artist.Id),
		gcTime: QueryAges.OneWeek,
	})

	useArtistTracks(artist.Id!)

	const refresh = () => {
		refetchAlbums()
		refetchFeaturedOn()
		refetchSimilar()
	}

	const value = {
		artist,
		albums,
		featuredOn,
		similarArtists,
		fetchingAlbums,
		fetchingFeaturedOn,
		fetchingSimilarArtists,
		refresh,
	}

	return <ArtistContext value={value}>{children}</ArtistContext>
}

export const useArtistContext = () => use(ArtistContext)
