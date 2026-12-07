import React, { useRef } from 'react'
import { AnimationCurve, View, type ViewSpec } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useFollowingRef } from '../../utils/Animated'
import { spaceTokens, type SpaceToken } from '../../../../theme/tokens'
import ItemImage from '../image'
import { useSwipeableRowContext } from './context'

interface HideableArtworkProps {
	item: BaseItemDto
	circular?: boolean
	marginRight?: SpaceToken
}

const FADE_SECONDS = 0.3

/**
 * Artwork wrapper that fades out as soon as the surrounding {@link SwipeableRow} moves.
 * The container defaults to a right margin of `2`.
 */
export default function HideableArtwork({
	item,
	circular,
	marginRight,
}: HideableArtworkProps): React.JSX.Element {
	const { tx } = useSwipeableRowContext()
	const shown = useRef(true)

	const fadeRef = useFollowingRef(tx, (view: ViewSpec, value: number) => {
		const next = value === 0
		if (next === shown.current) return
		shown.current = next
		view.animate(FADE_SECONDS, AnimationCurve.EaseInOut, () => {
			view.opacity = next ? 1 : 0
		}).startAnimation()
	})

	return (
		<View ref={fadeRef}>
			<View
				layout={{
					marginRight: spaceTokens[marginRight ?? '2'],
					marginVertical: 'auto',
					alignItems: 'center',
				}}>
				<ItemImage
					item={item}
					height='4'
					width='4'
					elevate
					circular={item.Type === BaseItemKind.MusicArtist || circular}
					imageOptions={{ maxWidth: 140, maxHeight: 140, quality: 90 }}
				/>
			</View>
		</View>
	)
}
