import { HitTestProbe } from './HitTestProbe.nitro'

/** The testID of the view UIKit's `window.hitTest` returns at a point in window coordinates (points), or its nearest ancestor with one. iOS Debug builds only. */
export function hitTestID(x: number, y: number) {
	return HitTestProbe.hitTestID(x, y)
}
