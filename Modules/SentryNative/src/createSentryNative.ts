import type { SentryNative, SentryNativeOptions } from './SentryNative.nitro'

export type { SentryNativeOptions } from './SentryNative.nitro'

export type NativeScope = {
	release?: { id?: string; version?: string; build?: string }
	user?: Record<string, unknown>
	contexts?: Record<string, Record<string, unknown>>
	tags?: Record<string, string>
	extra?: Record<string, unknown>
	environment?: string
	fingerprint?: string[]
	level?: string
}

export const createSentryNative = (getNative: () => SentryNative) => ({
	start: (options: SentryNativeOptions): boolean => {
		const dsn = options.dsn.trim()
		if (!dsn) return false
		return getNative().start({ ...options, dsn })
	},
	close: () => getNative().close(),
	isEnabled: () => getNative().isEnabled(),
	isSessionTrackingEnabled: () => getNative().isSessionTrackingEnabled(),
	fetchScope: async (): Promise<NativeScope | undefined> => {
		const json = await getNative().fetchContext()
		return json ? (JSON.parse(json) as NativeScope) : undefined
	},
})
