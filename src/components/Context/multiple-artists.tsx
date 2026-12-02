import ItemRow from '../Global/components/item-row'
import { StackActions } from '@react-navigation/native'
import { Sheet, YGroup } from 'tamagui'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import navigationRef from '../../screens/navigation'
import usePlayerStore, { useMultipleArtists } from '../../stores/player'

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
			transition='quickLessBouncy'
		>
			<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
			<Sheet.Handle color='primary' />
			<Sheet.Background backgroundColor='background' />
			<Sheet.Container>
				<YGroup gap='2' marginBottom={bottom} marginVertical='4' marginHorizontal='2'>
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
				</YGroup>
			</Sheet.Container>
		</Sheet>
	)
}
