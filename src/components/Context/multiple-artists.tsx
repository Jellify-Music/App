import { StackActions } from '@react-navigation/core'
import { useSafeAreaInsets, View } from 'nitro-ui-renderer'
import ItemRow from '../Global/components/item-row'
import Sheet from '../Global/components/sheet'
import navigationRef from '../../screens/navigation'
import usePlayerStore, { useMultipleArtists } from '../../stores/player'
import { spaceTokens } from '../../theme/tokens'

/**
 * Sheet listing the artists on the current track. Mounted alongside the player
 * in {@link App}, and opened by setting `multipleArtists` in the player store.
 */
export default function MultipleArtistsSheet(): React.JSX.Element {
	const artists = useMultipleArtists()

	const { bottom } = useSafeAreaInsets()

	const close = () => usePlayerStore.getState().setMultipleArtists(undefined)

	return (
		<Sheet
			open={!!artists}
			snapPointsMode='fit'
			modal
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={(open: boolean) => !open && close()}
			transition='quickLessBouncy'>
			<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
			<Sheet.Background backgroundColor='background' />
			<Sheet.Container>
				<View
					layout={{
						gap: spaceTokens['2'],
						marginBottom: bottom,
						paddingBottom: spaceTokens['2'],
						marginHorizontal: spaceTokens['2'],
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
			</Sheet.Container>
		</Sheet>
	)
}
