import { View } from 'nitro-ui-renderer'
import { propsOfType, viewOfProps } from './press'

/** The laid out frames of the player's artwork and of the space it has. Needs `recordPresses`. */
export function artworkFrames() {
	const props = propsOfType(View).findLast(
		({ style }) => (style as { boxShadow?: unknown } | undefined)?.boxShadow,
	)
	const artwork = props && viewOfProps(props)
	const space = artwork?.parent?.parent?.parent
	if (!artwork || !space) return undefined
	return { artwork: artwork.getFrame(), space: space.getFrame() }
}
