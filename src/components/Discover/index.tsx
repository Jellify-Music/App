import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useIsRestoring } from '@tanstack/react-query'
import RecentlyAdded from './components/just-added'
import PublicPlaylists from './components/public-playlists'
import SuggestedArtists from './components/suggested-artists'
import SuggestedAlbums from './components/suggested-albums'
import useDiscoverQueries from '../../api/mutations/discover'
import { useRecentlyAddedAlbums } from '../../api/queries/album'
import RecycledList from '../Global/components/Lists/recycled-list'
import { useTheme } from '../../theme'
import { getTokenValue } from '../../theme/helpers'
import { spaceTokens } from '../../theme/tokens'

const CONTENT = ['discover-content']

export default function Index(): React.JSX.Element {
	const theme = useTheme()

	const { mutateAsync: refreshAsync, isPending: refreshing } = useDiscoverQueries()

	const isRestoring = useIsRestoring()

	const { isPending: loadingInitialData } = useRecentlyAddedAlbums()

	const onRefresh = async () => {
		await refreshAsync()
	}

	return (
		<RecycledList<string>
			data={CONTENT}
			keyExtractor={(key) => key}
			renderItem={() => <DiscoverContent />}
			contentPadding={{ top: getTokenValue('4'), bottom: getTokenValue('4') }}
			showsVerticalScrollIndicator
			refreshControl={{
				refreshing: refreshing || isRestoring || loadingInitialData,
				onRefresh,
				tintColor: theme.primary,
			}}
		/>
	)
}

function DiscoverContent(): React.JSX.Element {
	return (
		<View layout={{ gap: spaceTokens['2'] }}>
			<RecentlyAdded />

			<PublicPlaylists />

			<SuggestedArtists />

			<SuggestedAlbums />
		</View>
	)
}
