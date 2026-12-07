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
