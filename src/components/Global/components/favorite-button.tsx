import { useCallback, useEffect, useRef } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { View, type ViewSpec } from 'nitro-ui-renderer'
import type { EventHandler } from '../../../types/Events'
import { useToggleFavorite } from '../../../api/mutations/favorite/toggle'
import { sizeTokens, spaceTokens } from '../../../theme/tokens'
import Icon from './icon'
import Spinner from './spinner'

interface FavoriteButtonProps {
	item: BaseItemDto
	onToggle?: EventHandler
}

function FavoriteIcon({
	iconName,
	onPress,
}: {
	iconName: 'heart' | 'heart-outline'
	onPress: () => void
}) {
	const mounted = useRef(false)

	useEffect(() => {
		mounted.current = true
	}, [])

	const enter = useCallback((view: ViewSpec | null) => {
		if (!view || !mounted.current) return
		view.setScale(0, 0, 1)
		view.animateSpring(0.4, 0.5, () => view.setScale(1, 1, 1)).startAnimation()
	}, [])

	return (
		<View key={iconName} ref={enter}>
			<Icon size='8' name={iconName} color='primary' onPress={onPress} />
		</View>
	)
}

export default function FavoriteButton({ item, onToggle }: FavoriteButtonProps): React.JSX.Element {
	const { isFavorite, isPending, toggleFavorite } = useToggleFavorite(item)

	const onPress = () => {
		toggleFavorite({
			item,
			onToggle,
		})
	}

	return isPending ? (
		<View
			layout={{
				width: 34 + spaceTokens['0-5'],
				height: sizeTokens['1'],
				alignItems: 'center',
				justifyContent: 'center',
			}}>
			<Spinner color='primary' />
		</View>
	) : (
		<FavoriteIcon iconName={isFavorite ? 'heart' : 'heart-outline'} onPress={onPress} />
	)
}
