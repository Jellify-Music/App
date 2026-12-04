import { ComponentProps } from 'react'
import { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { Sheet, View } from 'tamagui'
import { useRecentlyUpdatedPlaylists } from '../../api/queries/playlist'
import { AnimatedList } from '../Global/components/Lists/utils'
import type { LegendListRenderItemProps } from '@legendapp/list/react-native'
import { LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AddToPlaylistRow from './components/row'
import AddToPlaylistHeader from './components/header'
import {
	AddToPlaylistSheetParams,
	closeAddToPlaylistSheet,
	useAddToPlaylistSheet,
} from '../../stores/add-to-playlist'

// RN ScrollView props are compatible at runtime, but their web event types differ from Tamagui's
type SheetScrollViewProps = ComponentProps<typeof Sheet.ScrollView>

/**
 * Add to playlist sheet. Mounted alongside the player in {@link App}, and opened
 * via {@link openAddToPlaylistSheet}.
 */
export default function AddToPlaylistSheet(): React.JSX.Element {
	const params = useAddToPlaylistSheet()

	return (
		<Sheet
			open={!!params}
			snapPointsMode='percent'
			snapPoints={[85]}
			modal
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={(open: boolean) => !open && closeAddToPlaylistSheet()}
			transition='quickLessBouncy'
		>
			<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
			<Sheet.Background backgroundColor='background' />
			<Sheet.Container>
				{params && <AddToPlaylist tracks={params.tracks} source={params.source} />}
			</Sheet.Container>
		</Sheet>
	)
}

function AddToPlaylist({ tracks, source }: AddToPlaylistSheetParams): React.JSX.Element {
	const {
		data: playlists,
		isPending: playlistsFetchPending,
		isSuccess: playlistsFetchSuccess,
	} = useRecentlyUpdatedPlaylists()

	const { bottom } = useSafeAreaInsets()

	const renderItem = ({ item: playlist }: LegendListRenderItemProps<BaseItemDto>) => (
		<AddToPlaylistRow playlist={playlist} tracks={tracks} />
	)

	return (
		<View flex={1}>
			<AddToPlaylistHeader source={source} tracks={tracks} />
			{!playlistsFetchPending && playlistsFetchSuccess && (
				// Adding to a playlist moves it to the front of the list, so animate the reorder
				<AnimatedList<BaseItemDto>
					data={playlists}
					itemLayoutAnimation={LinearTransition.springify()}
					renderItem={renderItem}
					// Use the sheet's scroll view so scrolling and drag-to-dismiss cooperate
					renderScrollComponent={(props) => (
						<Sheet.ScrollView {...(props as SheetScrollViewProps)} />
					)}
					contentContainerStyle={{
						marginHorizontal: 14,
						paddingBottom: bottom,
					}}
				/>
			)}
		</View>
	)
}
