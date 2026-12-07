import React, { useEffect, useRef } from 'react'
import { AnimationCurve, View, type Animator, type ViewSpec } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useFollowingRef } from '../../utils/Animated'
import { spaceTokens, type SpaceToken } from '../../../../theme/tokens'
import ItemImage from '../image'
import { useSwipeableRowContext } from './context'

interface HideableArtworkProps {
	item: BaseItemDto
	circular?: boolean
	marginRight?: SpaceToken
	testID?: string
}

const FADE_SECONDS = 0.3

/**
 * Artwork wrapper that fades out as soon as the surrounding {@link SwipeableRow} moves
 * and fades back in once the row is at rest again.
 * The container defaults to a right margin of `2`.
 */
export default function HideableArtwork({
	item,
	circular,
	marginRight,
	testID,
}: HideableArtworkProps): React.JSX.Element {
	const { tx } = useSwipeableRowContext()
	const shown = useRef(true)
	const fade = useRef<Animator | undefined>(undefined)
	const reveal = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

	useEffect(() => () => clearTimeout(reveal.current), [])

	const fadeTo = (view: ViewSpec, next: boolean) => {
		if (next === shown.current) return
		shown.current = next
		fade.current?.stopAnimation(true)
		fade.current = view.animate(FADE_SECONDS, AnimationCurve.EaseInOut, () => {
			view.opacity = next ? 1 : 0
		})
		fade.current.startAnimation()
	}

	const fadeRef = useFollowingRef(tx, (view, value, settlesInMs) => {
		clearTimeout(reveal.current)
		if (value !== 0) fadeTo(view, false)
		else if (settlesInMs > 0) reveal.current = setTimeout(() => fadeTo(view, true), settlesInMs)
		else fadeTo(view, true)
	})

	return (
		<View ref={fadeRef}>
			<View
				testID={testID}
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
