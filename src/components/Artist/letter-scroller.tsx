import { useImperativeHandle, useState, type ComponentProps, type Ref } from 'react'
import { View } from 'nitro-ui-renderer'
import AZScroller from '../Global/components/AZScroller'

export type LetterScrollerRef = { setHeaderBottom: (bottom: number) => void }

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
	const [top, setTop] = useState(headerHeight)

	useImperativeHandle(
		ref,
		() => ({
			// Clamped, so nothing re-renders once the header has gone
			setHeaderBottom: (bottom: number) => setTop(Math.max(bottom, minTop)),
		}),
		[minTop],
	)

	if (!visible) return null

	return (
		<View layout={{ position: 'absolute', top, right: 0, bottom: 0, flexDirection: 'row' }}>
			<AZScroller {...props} />
		</View>
	)
}
