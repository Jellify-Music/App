import { StackActions } from '@react-navigation/core'
import { View } from 'nitro-ui-renderer'
import SheetContent from '../Global/components/sheet-content'
import ItemRow from '../Global/components/item-row'
import navigationRef from '../../screens/navigation'
import usePlayerStore, { useMultipleArtists } from '../../stores/player'
import { useLastDefined } from '../../screens/sheets'
import { useSheetBottomInset } from '../../providers/WindowSafeArea'

/**
 * Sheet listing the artists on the current track. A native sheet on the root stack, opened by
 * setting `multipleArtists` in the player store.
 */
export default function MultipleArtistsSheet(): React.JSX.Element {
	const artists = useLastDefined(useMultipleArtists())

	const bottom = useSheetBottomInset()

	return (
		<SheetContent>
			<View
				layout={{
					gap: 7,
					marginBottom: bottom,
					paddingBottom: 7,
					marginHorizontal: 7,
				}}>
				{artists?.map((artist) => (
					<ItemRow
						key={`${artist.Id}-${artist.Name}`}
						circular
						item={artist}
						onPress={() => {
							usePlayerStore.setState({
								multipleArtists: undefined,
								isPlayerOpen: false,
							})

							navigationRef.dispatch(
								StackActions.push('Artist', {
									artist,
								}),
							)
						}}
					/>
				))}
			</View>
		</SheetContent>
	)
}
