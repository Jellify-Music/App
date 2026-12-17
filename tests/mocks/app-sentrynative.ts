import type {
	NativeScope,
	SentryNativeOptions,
} from '../../Modules/SentryNative/src/createSentryNative'

export const calls: { name: string; options?: SentryNativeOptions }[] = []
export const state: { scope: NativeScope | undefined; enabled: boolean } = {
	scope: undefined,
	enabled: false,
}

export const startNativeSentry = (options: SentryNativeOptions) => {
	calls.push({ name: 'start', options })
	state.enabled = Boolean(options.dsn.trim())
	return state.enabled
}

export const closeNativeSentry = () => {
	calls.push({ name: 'close' })
	state.enabled = false
}

export const isNativeSentryEnabled = () => state.enabled

export const isNativeSessionTrackingEnabled = () => false

export const fetchNativeScope = async () => state.scope
