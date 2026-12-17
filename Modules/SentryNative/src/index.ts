import { createSentryNative } from './createSentryNative'
import { SentryNative } from './SentryNative.nitro'

export type { NativeScope, SentryNativeOptions } from './createSentryNative'

let native: SentryNative | undefined

const sentryNative = createSentryNative(() => (native ??= new SentryNative()))

export const startNativeSentry = sentryNative.start
export const closeNativeSentry = sentryNative.close
export const isNativeSentryEnabled = sentryNative.isEnabled
export const isNativeSessionTrackingEnabled = sentryNative.isSessionTrackingEnabled
export const fetchNativeScope = sentryNative.fetchScope
