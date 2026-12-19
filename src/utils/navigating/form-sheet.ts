import { Platform } from 'nitro-ui-core'
import { AndroidPermissions } from 'app-androidpermissions'
import type { StackNavigationOptions } from 'nitro-ui-navigation'

export const canUseFormSheet = Platform.OS === 'ios' || new AndroidPermissions().getApiLevel() >= 35

export const bottomSheetPresentation: 'formSheet' | 'modal' = canUseFormSheet
	? 'formSheet'
	: 'modal'

/**
 * Upstream's `bottomSheetPresentation` with `fitToContents` detents and a grabber.
 * react-native-screens draws an Android form sheet without the grabber, a header or rounded corners.
 */
export const bottomSheetOptions: StackNavigationOptions =
	bottomSheetPresentation === 'modal'
		? { presentation: 'card' }
		: Platform.OS === 'ios'
			? {
					presentation: 'modal',
					sheetAllowedDetents: 'fitToContents',
					sheetGrabberVisible: true,
				}
			: {
					presentation: 'modal',
					sheetAllowedDetents: 'fitToContents',
					sheetGrabberVisible: false,
					sheetCornerRadius: 0,
					headerShown: false,
				}

/** Upstream's `presentation: 'modal'`; react-native-screens ignores the grabber on a plain page sheet. */
export const modalOptions: StackNavigationOptions =
	Platform.OS === 'ios' ? { presentation: 'modal' } : { presentation: 'card' }

/**
 * A native sheet on every platform and API level (parity deviation): a Liquid Glass sheet on iOS and
 * a Material bottom sheet on Android, with their own drag, dismiss and Back handling, in place of
 * upstream's Tamagui sheets.
 */
export const nativeSheetOptions = (
	sheetAllowedDetents: number[] | 'fitToContents' = 'fitToContents',
): StackNavigationOptions => ({
	presentation: 'modal',
	headerShown: false,
	sheetAllowedDetents,
	sheetGrabberVisible: true,
})
