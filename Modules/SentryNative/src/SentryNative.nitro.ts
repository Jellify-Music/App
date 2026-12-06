import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/SentryNative'

export interface SentryNativeOptions {
	dsn: string
	environment: string
	sendDefaultPii: boolean
	enableAutoSessionTracking: boolean
	enableCrashHandler: boolean
	enableWatchdogTerminationTracking: boolean
	attachStacktrace: boolean
}

@iOS({ language: 'swift', implementation: { className: 'HybridSentryNative' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridSentryNative' } })
export declare class SentryNative extends HybridObject {
	public constructor()
	start(options: SentryNativeOptions): boolean
	close(): void
	isEnabled(): boolean
	isSessionTrackingEnabled(): boolean
	fetchContext(): Promise<string>
}
