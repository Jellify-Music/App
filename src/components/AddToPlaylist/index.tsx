import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useSafeAreaInsets, View } from 'nitro-ui-renderer'
import { useRecentlyUpdatedPlaylists } from '../../api/queries/playlist'
import Sheet from '../Global/components/sheet'
import { AnimatedList } from '../Global/components/Lists/utils'
import type { RecycledListRenderItemInfo } from '../Global/components/Lists/recycled-list'
import AddToPlaylistRow from './components/row'
import AddToPlaylistHeader from './components/header'
import {
	type AddToPlaylistSheetParams,
	closeAddToPlaylistSheet,
	useAddToPlaylistSheet,
} from '../../stores/add-to-playlist'

/** tamagui@3.3.3 `SheetScrollView`'s `paddingHorizontal: '2'` plus upstream's `marginHorizontal: 14` on the list. */
const ROW_INSET = 7 + 14

/**
 * Add to playlist sheet. Mounted alongside the navigator in {@link App}, and opened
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
			closeOnBack
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={(open: boolean) => !open && closeAddToPlaylistSheet()}
			transition='quickLessBouncy'>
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
	const handoff = Sheet.useListHandoff()

	const renderItem = ({ item: playlist }: RecycledListRenderItemInfo<BaseItemDto>) => (
		<AddToPlaylistRow playlist={playlist} tracks={tracks} />
	)

	return (
		<View layout={{ flex: 1 }}>
			<AddToPlaylistHeader source={source} tracks={tracks} />
			{!playlistsFetchPending && playlistsFetchSuccess && (
				// Adding to a playlist moves it to the front of the list, so animate the reorder
				<AnimatedList<BaseItemDto>
					data={playlists}
					itemLayoutAnimation
					renderItem={renderItem}
					{...handoff}
					layout={{ flex: 1 }}
					contentPadding={{ left: ROW_INSET, right: ROW_INSET, bottom }}
				/>
			)}
		</View>
	)
}
