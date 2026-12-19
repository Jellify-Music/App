import { useEffect, useRef } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { View, type ViewSpec } from 'nitro-ui-renderer'
import type { SpringPreset } from '../utils/sheet'
import type { EventHandler } from '../../../types/Events'
import { useToggleFavorite } from '../../../api/mutations/favorite/toggle'
import Icon from './icon'
import Spinner from './spinner'

interface FavoriteButtonProps {
	item: BaseItemDto
	onToggle?: EventHandler
}

/** `bouncy` {duration: 400, bounce: 0.5} from `@tamagui/animation-helpers@3.3.3`; the duration puts the undamped period at 0.4 s with NitroUI's omega = 4.6 / (dampingRatio * duration). */
const BOUNCY: SpringPreset = { duration: 0.586, dampingRatio: 0.5 }

export default function FavoriteButton({ item, onToggle }: FavoriteButtonProps): React.JSX.Element {
	const { isFavorite, isPending, toggleFavorite } = useToggleFavorite(item)
	const mounted = useRef(false)

	useEffect(() => {
		mounted.current = true
	}, [])

	const enter = (view: ViewSpec | null) => {
		if (!view || !mounted.current) return
		view.setScale(0, 0, 1)
		view.animateSpring(BOUNCY.duration, BOUNCY.dampingRatio, () =>
			view.setScale(1, 1, 1),
		).startAnimation()
	}

	const onPress = () => {
		toggleFavorite({
			item,
			onToggle,
		})
	}

	const iconName = isFavorite ? 'heart' : 'heart-outline'

	return isPending ? (
		<View
			layout={{
				width: 34 + 1,
				height: 20,
				alignItems: 'center',
				justifyContent: 'center',
			}}>
			<Spinner color='primary' />
		</View>
	) : (
		<View key={iconName} ref={enter}>
			<Icon size='8' name={iconName} color='primary' onPress={onPress} />
		</View>
	)
}
