import { Application } from 'nitro-ui-renderer'
import { Ota } from './Ota.nitro'
import { checkOTAVersion, findPatchUrl, type OTAVersionCheckResult } from './otaVersionChecker'

const ota = new Ota()

export interface RollbackHistoryRecord {
	timestamp: number
	fromVersion: string
	toVersion: string
	reason: 'crash_detected' | 'manual' | 'max_rollbacks_exceeded' | string
}

export interface OTATargetVersions {
	android?: string[]
	ios?: string[]
}

export interface OTAVersionConfig {
	version: string
	targetVersions?: OTATargetVersions
	isSemver?: boolean
	releaseNotes?: string
	patches?: Record<string, string>
}

export interface OTADownloadInfo {
	url: string
	patch: boolean
	bytes: number
}

type RollbackCallback = (record: RollbackHistoryRecord) => void

const rollbackListeners = new Set<RollbackCallback>()
let crashRollbacksFromPreviousSession: Promise<RollbackHistoryRecord[]> | null = null

function notifyRollback(record: RollbackHistoryRecord) {
	rollbackListeners.forEach((listener) => listener(record))
}

async function notifyLastRollback() {
	const history = await getRollbackHistory().catch(() => [])
	const last = history[history.length - 1]
	if (last) notifyRollback(last)
}

function loadCrashRollbacksOnce(): Promise<RollbackHistoryRecord[]> {
	crashRollbacksFromPreviousSession ??= getRollbackHistory()
		.then((history) => {
			const entries = history
				.slice(ota.getNotifiedRollbackCount())
				.filter((record) => record.reason === 'crash_detected')
			if (entries.length > 0) ota.acknowledgeRollbackHistory()
			return entries
		})
		.catch(() => [])
	return crashRollbacksFromPreviousSession
}

export function checkForOTAUpdates(versionCheckUrl: string): Promise<boolean> {
	return ota.checkForUpdates(versionCheckUrl)
}

export function downloadZipFromUrl(
	downloadUrl: string,
	onProgress?: (received: number, total: number) => void,
	bundleFilePath?: string,
): Promise<string> {
	return ota.downloadZipFromUrl(downloadUrl, onProgress, bundleFilePath)
}

export function getStoredOtaVersion(): string | null {
	return ota.getStoredOtaVersion() || null
}

export function getStoredUnzippedPath(): string | null {
	return ota.getStoredUnzippedPath() || null
}

export function reloadApp(): void {
	Application.reloadRuntime()
}

export function isPatchSupported(): boolean {
	try {
		return ota.supportsPatches() === true
	} catch {
		return false
	}
}

export async function rollbackToPreviousBundle(): Promise<boolean> {
	const success = await ota.rollbackToPreviousBundle()
	if (success) await notifyLastRollback()
	return success
}

export function confirmBundle(): void {
	ota.confirmBundle()
}

export async function getBlacklistedVersions(): Promise<string[]> {
	try {
		return JSON.parse(await ota.getBlacklistedVersions()) as string[]
	} catch {
		return []
	}
}

export async function getRollbackHistory(): Promise<RollbackHistoryRecord[]> {
	try {
		return JSON.parse(await ota.getRollbackHistory()) as RollbackHistoryRecord[]
	} catch {
		return []
	}
}

export async function markCurrentBundleAsBad(reason: string): Promise<void> {
	await ota.markCurrentBundleAsBad(reason)
	await notifyLastRollback()
}

export function onRollback(callback: RollbackCallback): () => void {
	rollbackListeners.add(callback)
	loadCrashRollbacksOnce().then((records) => records.forEach((record) => callback(record)))
	return () => {
		rollbackListeners.delete(callback)
	}
}

export function getAppVersion(): string {
	return ota.getAppVersion()
}

export async function checkForOTAUpdatesJS(
	versionCheckUrl?: string,
	appVersion?: string,
): Promise<OTAVersionCheckResult | null> {
	if (!versionCheckUrl) return null
	const result = await checkOTAVersion(
		versionCheckUrl,
		getStoredOtaVersion(),
		appVersion || getAppVersion(),
	)
	if (result.hasUpdate && (await getBlacklistedVersions()).includes(result.remoteVersion)) {
		return { ...result, hasUpdate: false }
	}
	return result
}

export async function hasOTAUpdate(
	versionCheckUrl?: string,
	appVersion?: string,
): Promise<boolean> {
	if (!versionCheckUrl) return false
	try {
		const result = await checkForOTAUpdatesJS(versionCheckUrl, appVersion)
		return result !== null && result.hasUpdate && result.isCompatible
	} catch (error) {
		console.error('OTA: Error checking for compatible updates:', error)
		return false
	}
}

export class OTAUpdateManager {
	private downloadUrl: string
	private versionCheckUrl?: string
	lastDownload: OTADownloadInfo | null = null

	constructor(downloadUrl: string, versionCheckUrl?: string) {
		this.downloadUrl = downloadUrl
		this.versionCheckUrl = versionCheckUrl
	}

	checkForUpdates(): Promise<boolean> {
		return checkForOTAUpdates(this.versionCheckUrl || this.downloadUrl)
	}

	checkForUpdatesJS(appVersion?: string): Promise<OTAVersionCheckResult | null> {
		return checkForOTAUpdatesJS(this.versionCheckUrl, appVersion)
	}

	hasCompatibleUpdate(appVersion?: string): Promise<boolean> {
		return hasOTAUpdate(this.versionCheckUrl, appVersion)
	}

	async downloadUpdate(
		onProgress?: (received: number, total: number) => void,
		bundleFilePath?: string,
	): Promise<string> {
		let bytes = 0
		const trackProgress = (received: number, total: number) => {
			if (received === total) bytes = received
			onProgress?.(received, total)
		}
		const patchUrl = await this.findPatchUrl()
		if (patchUrl) {
			try {
				const path = await downloadZipFromUrl(patchUrl, trackProgress, bundleFilePath)
				this.lastDownload = { url: patchUrl, patch: true, bytes }
				return path
			} catch (error) {
				console.warn('OTA: Patch failed, downloading full bundle:', error)
			}
		}
		const path = await downloadZipFromUrl(this.downloadUrl, trackProgress, bundleFilePath)
		this.lastDownload = { url: this.downloadUrl, patch: false, bytes }
		return path
	}

	private async findPatchUrl(): Promise<string | null> {
		const currentVersion = getStoredOtaVersion()
		if (!this.versionCheckUrl || !currentVersion || !isPatchSupported()) return null
		try {
			return await findPatchUrl(this.versionCheckUrl, currentVersion)
		} catch (error) {
			console.warn('OTA: Could not read patch manifest:', error)
			return null
		}
	}

	getVersion(): string | null {
		return getStoredOtaVersion()
	}

	getUnzippedPath(): string | null {
		return getStoredUnzippedPath()
	}

	reloadApp(): void {
		reloadApp()
	}

	rollback(): Promise<boolean> {
		return rollbackToPreviousBundle()
	}

	confirm(): void {
		confirmBundle()
	}

	getBlacklist(): Promise<string[]> {
		return getBlacklistedVersions()
	}

	getHistory(): Promise<RollbackHistoryRecord[]> {
		return getRollbackHistory()
	}

	markAsBad(reason: string = 'manual'): Promise<void> {
		return markCurrentBundleAsBad(reason)
	}

	onRollback(callback: RollbackCallback): () => void {
		return onRollback(callback)
	}
}

export { githubOTA } from './githubUtils'
export type { OTAVersionCheckResult } from './otaVersionChecker'
export {
	checkOTAVersion,
	fetchVersionConfig,
	findPatchUrl,
	resolvePatchUrl,
	hasCompatibleUpdate as checkCompatibleUpdate,
} from './otaVersionChecker'
