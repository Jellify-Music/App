import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import Track from '../Global/components/Track'
import JText from '../Global/components/text'
import { closeAllSwipeableRows } from '../Global/components/SwipeableRow/registery'
import useInstantMix from '../../api/queries/instant-mix'
import List from '../Global/components/Lists/utils'
import MixTrackListHeader from './header'
import { useTheme } from '../../theme'
import { sizableTextMetrics } from '../../theme/tokens'

export default function InstantMix(): React.JSX.Element {
	const { t } = useTranslation()

	const { data: mix, isFetching, refetch } = useInstantMix()

	const theme = useTheme()

	const onRefresh = () => {
		refetch()
	}

	return (
		<List<BaseItemDto>
			data={mix ?? []}
			layout={{ flex: 1 }}
			onScrollBeginDrag={closeAllSwipeableRows}
			renderItem={({ item, index }) => (
				<Track
					showArtwork
					track={item}
					index={index}
					queue={'Instant Mix'}
					tracklist={mix}
				/>
			)}
			ListHeaderComponent={<MixTrackListHeader />}
			ListEmptyComponent={
				!isFetching ? (
					<JText fontSize='4' color='neutral' {...sizableTextMetrics('4')}>
						{t('instantMix.noTracks')}
					</JText>
				) : undefined
			}
			refreshControl={{
				refreshing: isFetching,
				onRefresh,
				tintColor: theme.success,
			}}
		/>
	)
}
