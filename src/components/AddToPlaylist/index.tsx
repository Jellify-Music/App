import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useRecentlyUpdatedPlaylists } from '../../api/queries/playlist'
import SheetContent from '../Global/components/sheet-content'
import { AnimatedList } from '../Global/components/Lists/utils'
import type { RecycledListRenderItemInfo } from '../Global/components/Lists/recycled-list'
import AddToPlaylistRow from './components/row'
import AddToPlaylistHeader from './components/header'
import { type AddToPlaylistSheetParams, useAddToPlaylistSheet } from '../../stores/add-to-playlist'
import { useLastDefined } from '../../screens/sheets'
import { useSheetBottomInset } from '../../providers/WindowSafeArea'

/** tamagui@3.3.3 `SheetScrollView`'s `paddingHorizontal: '2'` plus upstream's `marginHorizontal: 14` on the list. */
const ROW_INSET = 7 + 14

/**
 * Add to playlist sheet. A native sheet on the root stack, opened via {@link openAddToPlaylistSheet}.
 */
export default function AddToPlaylistSheet(): React.JSX.Element {
	const params = useLastDefined(useAddToPlaylistSheet())

	return params ? <AddToPlaylist tracks={params.tracks} source={params.source} /> : <></>
}

function AddToPlaylist({ tracks, source }: AddToPlaylistSheetParams): React.JSX.Element {
	const {
		data: playlists,
		isPending: playlistsFetchPending,
		isSuccess: playlistsFetchSuccess,
	} = useRecentlyUpdatedPlaylists()

	const bottom = useSheetBottomInset()

	const renderItem = ({ item: playlist }: RecycledListRenderItemInfo<BaseItemDto>) => (
		<AddToPlaylistRow playlist={playlist} tracks={tracks} />
	)

	return (
		<SheetContent fill>
			<AddToPlaylistHeader source={source} tracks={tracks} />
			{!playlistsFetchPending && playlistsFetchSuccess && (
				// Adding to a playlist moves it to the front of the list, so animate the reorder
				<AnimatedList<BaseItemDto>
					data={playlists}
					itemLayoutAnimation
					renderItem={renderItem}
					isNestedScrollingEnabled
					layout={{ flex: 1 }}
					contentPadding={{ left: ROW_INSET, right: ROW_INSET, bottom }}
				/>
			)}
		</SheetContent>
	)
}
