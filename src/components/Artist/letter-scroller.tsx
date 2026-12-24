import { useImperativeHandle, useState, type ComponentProps, type Ref } from 'react'
import { View } from 'nitro-ui-renderer'
import AZScroller from '../Global/components/AZScroller'

export type LetterScrollerRef = { setOffset: (offset: number) => void }

/**
 * The library's A-Z scroller floating over the artist's tracks. It starts below the page's header
 * and follows it up, stopping under the top bar.
 *
 * It holds its own position, so scrolling doesn't re-render the page.
 */
export default function ArtistLetterScroller({
	ref,
	visible,
	headerHeight,
	minTop,
	...props
}: ComponentProps<typeof AZScroller> & {
	ref: Ref<LetterScrollerRef>
	visible: boolean
	headerHeight: number
	minTop: number
}) {
	const [offset, setOffset] = useState(0)
	const top = Math.max(headerHeight - offset, minTop)

	useImperativeHandle(
		ref,
		() => ({
			// Clamped, so nothing re-renders once the header has gone
			setOffset: (next: number) =>
				setOffset(Math.min(Math.max(next, 0), headerHeight - minTop)),
		}),
		[headerHeight, minTop],
	)

	if (!visible) return null

	return (
		<View layout={{ position: 'absolute', top, right: 0, bottom: 0, flexDirection: 'row' }}>
			<AZScroller {...props} />
		</View>
	)
}
