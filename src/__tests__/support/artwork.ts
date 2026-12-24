import { View } from 'nitro-ui-renderer'
import { propsOfType, viewOfProps } from './press'

/** The laid out frames of the player's artwork and of the space it has, and the opacity it fades to. Needs `recordPresses`. */
export function artworkFrames() {
	const props = propsOfType(View).findLast(
		({ children }) =>
			(children as { props?: { testID?: string } } | undefined)?.props?.testID ===
			'player-image-test-id',
	)
	const artwork = props && viewOfProps(props)
	const fade = artwork?.parent?.parent
	const space = fade?.parent
	if (!artwork || !fade || !space) return undefined
	return { artwork: artwork.getFrame(), space: space.getFrame(), opacity: fade.opacity }
}
