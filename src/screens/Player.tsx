import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import { Platform } from 'nitro-ui-core'
import PlayerScreen from '../components/Player'
import type { RootStackParamList } from './types'

/**
 * The player route. On Android the Material sheet takes every downward drag on an expanded sheet,
 * so on the queue page, where a downward drag pages back to the player, the sheet isn't draggable.
 * iOS leaves the drag to the pager on its own.
 */
export default function PlayerRoute(): React.JSX.Element {
	const navigation = useNavigation<StackNavigationProp<RootStackParamList, 'Player'>>()

	const onPageChange = (page: number) => {
		if (Platform.OS === 'android') navigation.setOptions({ gestureEnabled: page === 0 })
	}

	return <PlayerScreen onPageChange={onPageChange} />
}
