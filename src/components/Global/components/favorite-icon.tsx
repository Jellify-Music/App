import { useEffect, useRef, useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { useIsFavorite } from '../../../api/queries/user-data'
import Icon from './icon'

const BOUNCY_DURATION_SECONDS = 0.4
const BOUNCY_DAMPING_RATIO = 0.5

/**
 * This component is used to display a favorite icon for a given item.
 * It is used in the {@link Track} component.
 *
 * @param item - The item to display the favorite icon for.
 * @returns A React component that displays a favorite icon for a given item.
 */
export default function FavoriteIcon({ item }: { item: BaseItemDto }) {
	const { data: isFavorite } = useIsFavorite(item)
	const [mounted, setMounted] = useState(Boolean(isFavorite))
	const viewRef = useRef<ViewRef | null>(null)
	const initial = useRef(true)

	if (isFavorite && !mounted) setMounted(true)

	useEffect(() => {
		if (initial.current) {
			initial.current = false
			return
		}
		const view = viewRef.current
		if (!view) return

		if (isFavorite) {
			view.setScale(0, 0, 1)
			view.animateSpring(BOUNCY_DURATION_SECONDS, BOUNCY_DAMPING_RATIO, () =>
				view.setScale(1, 1, 1),
			).startAnimation()
			return
		}

		view.animateSpring(BOUNCY_DURATION_SECONDS, BOUNCY_DAMPING_RATIO, () =>
			view.setScale(0, 0, 1),
		).startAnimation()
		const timer = setTimeout(() => setMounted(false), BOUNCY_DURATION_SECONDS * 1000)
		return () => clearTimeout(timer)
	}, [isFavorite])

	if (!mounted) return null

	return (
		<View key={`favorite-icon-${item.Id}`} ref={viewRef}>
			<Icon size='4' name='heart' color='primary' />
		</View>
	)
}
