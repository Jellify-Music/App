import { useEffect, useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { Animated, transitions } from 'app-animations'
import { View } from 'nitro-ui-renderer'
import type { EventHandler } from '../../../types/Events'
import { useToggleFavorite } from '../../../api/mutations/favorite/toggle'
import Icon from './icon'
import Spinner from './spinner'

interface FavoriteButtonProps {
	item: BaseItemDto
	onToggle?: EventHandler
}

export default function FavoriteButton({ item, onToggle }: FavoriteButtonProps): React.JSX.Element {
	const { isFavorite, isPending, toggleFavorite } = useToggleFavorite(item)
	// Bounces when the heart changes, but not when the button first shows
	const [mounted, setMounted] = useState(false)

	useEffect(() => setMounted(true), [])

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
		<Animated.View
			key={iconName}
			initial={mounted ? { scale: 0 } : undefined}
			animate={{ scale: 1 }}
			transition={transitions.bouncy}>
			<Icon size='8' name={iconName} color='primary' onPress={onPress} />
		</Animated.View>
	)
}
