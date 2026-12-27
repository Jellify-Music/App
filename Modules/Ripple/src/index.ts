import type {} from 'nitro-core'
import {
	processColor,
	registerView,
	viewPropsSetters,
	type ColorValue,
	type SharedViewProps,
} from 'nitro-ui-renderer'
import { Ripple as NativeRipple } from './Ripple.nitro'

export interface RippleProps extends SharedViewProps {
	/** The ripple's colour. Defaults to the platform's. */
	rippleColor?: ColorValue
	/** The corner radius in points the ripple is clipped to. Defaults to 0. */
	rippleCornerRadius?: number
}

/**
 * Whether this build of the app has the native ripple view. OTA bundles reach builds made before it existed,
 * so check this before rendering a {@link Ripple} and fall back to another press effect when it's false.
 *
 * Reads the global proxy rather than importing `NitroModules` from nitro-core: a value import from
 * nitro-core in app code changes the static framework's ID, and OTA bundles only load on a binary whose
 * framework ID matches.
 */
export const isRippleSupported =
	globalThis.NitroModulesProxy?.hasHybridClass('app.ripple.Ripple') ?? false

declare module 'nitro-ui-renderer' {
	interface ViewDefinitionMap {
		AppRipple: { view: NativeRipple; props: RippleProps }
	}
}

/**
 * Draws Material's touch ripple over its children on Android: wrap a pressable in it. A plain container on iOS.
 */
export const Ripple = registerView('AppRipple', () => new NativeRipple(), {
	...viewPropsSetters,
	rippleColor: (view, color) => {
		view.rippleColor = color === undefined ? undefined : processColor(color)
	},
	rippleCornerRadius: (view, radius) => {
		view.rippleCornerRadius = radius ?? 0
	},
})
