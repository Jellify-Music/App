import { useEffect, useRef, useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { ViewRef } from 'nitro-ui-renderer'
import type { SpringPreset } from '../utils/sheet'
import { useIsFavorite } from '../../../api/queries/user-data'
import Icon from './icon'

/** `bouncy` {duration: 400, bounce: 0.5} from `@tamagui/animation-helpers@3.3.3`; the duration puts the undamped period at 0.4 s with NitroUI's omega = 4.6 / (dampingRatio * duration). */
const BOUNCY: SpringPreset = { duration: 0.586, dampingRatio: 0.5 }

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
	const viewRef = useRef<ViewRef | null>(null)
	const ready = useRef(false)
	const exiting = useRef(false)
	const initial = useRef(true)

	if (isFavorite && !mounted) setMounted(true)

	useEffect(() => {
		ready.current = true
	}, [])

	const bounceIn = (view: ViewRef) => {
		view.setScale(0, 0, 1)
		view.animateSpring(BOUNCY.duration, BOUNCY.dampingRatio, () =>
			view.setScale(1, 1, 1),
		).startAnimation()
	}

	const enter = (view: ViewRef | null) => {
		viewRef.current = view
		if (view && ready.current) bounceIn(view)
	}

	useEffect(() => {
		if (initial.current) {
			initial.current = false
			return
		}
		const view = viewRef.current
		if (!view) return

		if (isFavorite) {
			if (exiting.current) bounceIn(view)
			exiting.current = false
			return
		}

		exiting.current = true
		view.animateSpring(BOUNCY.duration, BOUNCY.dampingRatio, () =>
			view.setScale(0, 0, 1),
		).startAnimation()
		const timer = setTimeout(() => {
			exiting.current = false
			setMounted(false)
		}, BOUNCY.duration * 1000)
		return () => clearTimeout(timer)
	}, [isFavorite])

	if (!mounted) return null

	return (
		<Icon key={`favorite-icon-${item.Id}`} ref={enter} size='4' name='heart' color='primary' />
	)
}
