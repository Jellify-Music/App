import React, { useEffect, useRef } from 'react'
import { transitions, useAnimationControls, useAnimatedValueEvent } from 'app-animations'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import ItemImage from '../image'
import { useSwipeableRowContext } from './context'

interface HideableArtworkProps {
	item: BaseItemDto
	circular?: boolean
	marginRight?: number
	testID?: string
}

const ARTWORK_IMAGE_OPTIONS = { maxWidth: 140, maxHeight: 140, quality: 90 }

/**
 * Artwork wrapper that fades out as soon as the surrounding {@link SwipeableRow} moves
 * and fades back in once the row is at rest again.
 * The container defaults to a right margin of 7.
 */
export default function HideableArtwork({
	item,
	circular,
	marginRight,
	testID,
}: HideableArtworkProps): React.JSX.Element {
	const { tx } = useSwipeableRowContext()
	const artwork = useAnimationControls({ opacity: 1 })
	const reveal = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

	useEffect(() => () => clearTimeout(reveal.current), [])

	useAnimatedValueEvent(tx, (x, seconds) => {
		clearTimeout(reveal.current)
		if (x !== 0) artwork.animateTo({ opacity: 0 }, transitions.ease)
		else
			reveal.current = setTimeout(
				() => artwork.animateTo({ opacity: 1 }, transitions.ease),
				seconds * 1000,
			)
	})

	return (
		<ItemImage
			item={item}
			height='4'
			width='4'
			elevate
			circular={item.Type === BaseItemKind.MusicArtist || circular}
			imageOptions={ARTWORK_IMAGE_OPTIONS}
			containerRef={artwork.ref}
			containerTestID={testID}
			containerMargin={{ marginRight: marginRight ?? 7, marginVertical: 'auto' }}
		/>
	)
}
