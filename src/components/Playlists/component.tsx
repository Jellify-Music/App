import React from 'react'
import { View } from 'nitro-ui-renderer'
import type { UseQueryResult } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import ItemRow from '../Global/components/item-row'
import { closeAllSwipeableRows } from '../Global/components/SwipeableRow/registery'
import List from '../Global/components/Lists/utils'
import JText from '../Global/components/text'
import { useTheme } from '../../theme'
import { sizableTextMetrics } from '../../theme/tokens'

export interface PlaylistsProps {
	query: UseQueryResult<BaseItemDto[], unknown>
}
export default function Playlists({ query }: PlaylistsProps): React.JSX.Element {
	const { t } = useTranslation()

	const theme = useTheme()

	const renderItem = ({ item: playlist, index }: { item: BaseItemDto; index: number }) => (
		<ItemRow item={playlist} testID={`playlist-item-${index}`} />
	)

	const onRefresh = () => {
		query.refetch()
	}

	return (
		<List
			data={query.data ?? []}
			refreshControl={{
				refreshing: query.isFetching,
				onRefresh,
				tintColor: theme.primary,
			}}
			renderItem={renderItem}
			onScrollBeginDrag={closeAllSwipeableRows}
			ListEmptyComponent={
				<View className='flex-1 justify-center items-center'>
					<JText
						fontSize='4'
						{...sizableTextMetrics('4')}
						className='my-auto'
						color='borderColor'>
						{t('playlist.none')}
					</JText>
				</View>
			}
		/>
	)
}
