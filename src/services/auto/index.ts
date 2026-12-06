import { Platform } from 'nitro-ui-core'
import { registerAndroidAutoService } from './android-auto'
import { registerCarPlayService } from './carplay/stand-in'

/**
 * Registers the appropriate auto service (CarPlay on iOS, Android Auto on Android) based on the platform.
 */
export default function registerAutoService() {
	if (Platform.OS === 'ios') {
		registerCarPlayService()
	} else if (Platform.OS === 'android') {
		registerAndroidAutoService()
	}
}
