import type { TAudioDevice, TAudioOutputType } from 'nitro-ui-player'
import type { MaterialDesignIconsIconName } from '../Global/components/icon'

/** Values of Android's `AudioDeviceInfo.TYPE_*`. */
const ANDROID_SPEAKER = 2
const ANDROID_WIRED_HEADSET = 3
const ANDROID_WIRED_HEADPHONES = 4
const ANDROID_HDMI = 9
const ANDROID_USB_DEVICE = 11
const ANDROID_USB_HEADSET = 22

type LocalOutput = {
	icon: MaterialDesignIconsIconName
	/** The device's own speaker, which the system names after the phone model or just "Speaker". */
	isBuiltIn: boolean
}

export function describeAndroidDevice({ type }: Pick<TAudioDevice, 'type'>): LocalOutput {
	switch (type) {
		case ANDROID_SPEAKER:
			return { icon: 'cellphone', isBuiltIn: true }
		case ANDROID_WIRED_HEADSET:
		case ANDROID_WIRED_HEADPHONES:
			return { icon: 'headphones', isBuiltIn: false }
		case ANDROID_USB_DEVICE:
		case ANDROID_USB_HEADSET:
			return { icon: 'usb', isBuiltIn: false }
		case ANDROID_HDMI:
			return { icon: 'television', isBuiltIn: false }
		default:
			return { icon: 'bluetooth', isBuiltIn: false }
	}
}

const IOS_ICONS: Record<TAudioOutputType, MaterialDesignIconsIconName> = {
	built_in_speaker: 'cellphone',
	built_in_earpiece: 'cellphone',
	wired_headphones: 'headphones',
	line_out: 'headphones',
	bluetooth: 'bluetooth',
	usb: 'usb',
	airplay: 'cast-audio-variant',
	car_audio: 'car',
	hdmi: 'television',
	unknown: 'speaker',
}

export function describeIosOutput(type: TAudioOutputType): LocalOutput {
	return {
		icon: IOS_ICONS[type],
		isBuiltIn: type === 'built_in_speaker' || type === 'built_in_earpiece',
	}
}
