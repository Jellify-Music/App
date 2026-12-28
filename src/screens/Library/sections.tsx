import type React from 'react'
import { View } from 'nitro-ui-renderer'
import LibraryToolbar, { type LibrarySectionName } from '../../components/Library/toolbar'
import ArtistsTab from '../../components/Library/components/artists-tab'
import AlbumsTab from '../../components/Library/components/albums-tab'
import TracksTab from '../../components/Library/components/tracks-tab'
import PlaylistsTab from '../../components/Library/components/playlists-tab'
import InfiniteItemList, { ItemList } from '../../components/Global/components/Lists/item-list'
import { useGenres } from '../../api/queries/genre'
import { useInternetRadios } from '../../api/queries/radio'

function LibrarySection({
	section,
	children,
}: {
	section: LibrarySectionName
	children: React.ReactNode
}): React.JSX.Element {
	return (
		<View layout={{ flex: 1 }}>
			<LibraryToolbar section={section} />
			{children}
		</View>
	)
}

export function ArtistsScreen(): React.JSX.Element {
	return (
		<LibrarySection section='Artists'>
			<ArtistsTab />
		</LibrarySection>
	)
}

export function AlbumsScreen(): React.JSX.Element {
	return (
		<LibrarySection section='Albums'>
			<AlbumsTab />
		</LibrarySection>
	)
}

export function LibraryTracksScreen(): React.JSX.Element {
	return (
		<LibrarySection section='Tracks'>
			<TracksTab />
		</LibrarySection>
	)
}

export function PlaylistsScreen(): React.JSX.Element {
	return (
		<LibrarySection section='Playlists'>
			<PlaylistsTab />
		</LibrarySection>
	)
}

export function GenresScreen(): React.JSX.Element {
	const genresInfiniteQuery = useGenres()

	return <InfiniteItemList infiniteQuery={genresInfiniteQuery} />
}

export function RadiosScreen(): React.JSX.Element {
	const radiosQuery = useInternetRadios()

	return <ItemList query={radiosQuery} queue='Radio' />
}
