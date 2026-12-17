import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/Ota'

@iOS({ language: 'swift', implementation: { className: 'HybridOta' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridOta' } })
export declare class Ota extends HybridObject {
	public constructor()
	getAppVersion(): string
	checkForUpdates(versionCheckUrl: string): Promise<boolean>
	downloadZipFromUrl(
		downloadUrl: string,
		onProgress: ((received: number, total: number) => void) | undefined,
		bundleFilePath: string | undefined,
	): Promise<string>
	getStoredOtaVersion(): string | undefined
	getStoredUnzippedPath(): string | undefined
	supportsPatches(): boolean
	rollbackToPreviousBundle(): Promise<boolean>
	confirmBundle(): void
	getBlacklistedVersions(): Promise<string>
	getRollbackHistory(): Promise<string>
	markCurrentBundleAsBad(reason: string): Promise<void>
	getNotifiedRollbackCount(): number
	acknowledgeRollbackHistory(): void
}
