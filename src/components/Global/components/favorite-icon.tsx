import { useEffect, useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { transitions, useAnimation } from 'app-animations'
import { useIsFavorite } from '../../../api/queries/user-data'
import Icon from './icon'

/**
 * This component is used to display a favorite icon for a given item.
 * It is used in the {@link Track} component.
 *
 * @param item - The item to display the favorite icon for.
 * @returns A React component that displays a favorite icon for a given item.
 */
export default function FavoriteIcon({ item }: { item: BaseItemDto }) {
	const { data: isFavorite } = useIsFavorite(item)
	return <FavoriteIconView item={item} isFavorite={isFavorite} />
}

export function FavoriteIconView({
	item,
	isFavorite,
}: {
	item: BaseItemDto
	isFavorite: boolean | undefined
}) {
	const [mounted, setMounted] = useState(Boolean(isFavorite))
	// A favorite that shows with its row doesn't bounce in; one added later does
	const [bouncesIn, setBouncesIn] = useState(!isFavorite)

	if (isFavorite && !mounted) setMounted(true)

	useEffect(() => {
		if (isFavorite || !mounted) return
		const timer = setTimeout(() => {
			setMounted(false)
			setBouncesIn(true)
		}, transitions.bouncy.duration * 1000)
		return () => clearTimeout(timer)
	}, [isFavorite, mounted])

	if (!mounted) return null

	return (
		<BouncingHeart
			key={`favorite-icon-${item.Id}`}
			shown={Boolean(isFavorite)}
			bouncesIn={bouncesIn}
		/>
	)
}

function BouncingHeart({ shown, bouncesIn }: { shown: boolean; bouncesIn: boolean }) {
	const ref = useAnimation({
		initial: bouncesIn ? { scale: 0 } : undefined,
		animate: { scale: shown ? 1 : 0 },
		transition: transitions.bouncy,
	})

	return <Icon ref={ref} size='4' name='heart' color='primary' />
}
