import { Platform } from 'nitro-ui-core'
import type { OTAVersionConfig } from './index'

function parseSemver(version: string): [number, number, number] | null {
	const match = version.trim().match(/^(\d+)\.(\d+)\.(\d+)$/)
	if (!match) return null
	return [
		parseInt(match[1] as string, 10),
		parseInt(match[2] as string, 10),
		parseInt(match[3] as string, 10),
	]
}

function compareSemver(v1: string, v2: string): number | null {
	const a = parseSemver(v1)
	const b = parseSemver(v2)
	if (!a || !b) return null
	for (let i = 0; i < 3; i++) {
		if (a[i] !== b[i]) return (a[i] as number) > (b[i] as number) ? 1 : -1
	}
	return 0
}

function isVersionTargeted(
	targetVersions: OTAVersionConfig['targetVersions'],
	currentAppVersion: string,
): boolean {
	if (!targetVersions || !currentAppVersion) return true
	const targetList = targetVersions[Platform.OS]
	if (!targetList || targetList.length === 0) return true
	return targetList.includes(currentAppVersion)
}

export interface OTAVersionCheckResult {
	hasUpdate: boolean
	isCompatible: boolean
	remoteVersion: string
	currentVersion: string | null
	metadata?: {
		isSemver?: boolean
		releaseNotes?: string
		targetVersions?: OTAVersionConfig['targetVersions']
	}
}

export async function fetchVersionConfig(
	versionCheckUrl: string,
): Promise<{ remoteVersion: string; config: OTAVersionConfig | null }> {
	const response = await fetch(versionCheckUrl)
	const contentType = response.headers.get('content-type')

	let remoteVersion: string
	let versionConfig: OTAVersionConfig | null = null

	if (contentType && contentType.includes('application/json')) {
		const jsonData = (await response.json()) as { version?: unknown }
		if (!jsonData || typeof jsonData !== 'object' || !jsonData.version) {
			throw new Error('Invalid JSON response: missing version field')
		}
		versionConfig = jsonData as OTAVersionConfig
		remoteVersion = String(versionConfig.version)
	} else {
		const data = await response.text()
		if (!data) throw new Error('Empty response from version check URL')
		remoteVersion = data.trim()
		try {
			const jsonData = JSON.parse(data)
			if (!jsonData || typeof jsonData !== 'object' || !jsonData.version) {
				throw new Error('Invalid JSON response: missing version field')
			}
			versionConfig = jsonData as OTAVersionConfig
			remoteVersion = String(versionConfig.version)
		} catch {
			versionConfig = null
		}
	}

	return { remoteVersion, config: versionConfig }
}

export function resolvePatchUrl(manifestUrl: string, patchRef: string): string {
	if (/^[a-z][a-z0-9+.-]*:\/\//i.test(patchRef)) return patchRef
	const base = manifestUrl.split(/[?#]/)[0] ?? manifestUrl
	return base.slice(0, base.lastIndexOf('/') + 1) + patchRef
}

export async function findPatchUrl(
	manifestUrl: string,
	fromVersion: string,
): Promise<string | null> {
	const { config } = await fetchVersionConfig(manifestUrl)
	const patchRef = config?.patches?.[fromVersion]
	return typeof patchRef === 'string' && patchRef ? resolvePatchUrl(manifestUrl, patchRef) : null
}

function metadataOf(config: OTAVersionConfig | null): OTAVersionCheckResult['metadata'] {
	if (!config) return undefined
	return {
		isSemver: config.isSemver,
		releaseNotes: config.releaseNotes,
		targetVersions: config.targetVersions,
	}
}

export async function checkOTAVersion(
	versionCheckUrl: string,
	currentOtaVersion: string | null,
	currentAppVersion: string,
): Promise<OTAVersionCheckResult> {
	const { remoteVersion, config } = await fetchVersionConfig(versionCheckUrl)
	const isCompatible = config ? isVersionTargeted(config.targetVersions, currentAppVersion) : true

	if (!currentOtaVersion) {
		return {
			hasUpdate: true,
			isCompatible,
			remoteVersion,
			currentVersion: null,
			metadata: metadataOf(config),
		}
	}

	let hasUpdate: boolean
	if (config?.isSemver) {
		const comparison = compareSemver(remoteVersion, currentOtaVersion)
		hasUpdate = comparison === null ? remoteVersion !== currentOtaVersion : comparison > 0
	} else {
		hasUpdate = remoteVersion !== currentOtaVersion
	}

	return {
		hasUpdate,
		isCompatible,
		remoteVersion,
		currentVersion: currentOtaVersion,
		metadata: metadataOf(config),
	}
}

export async function hasCompatibleUpdate(
	versionCheckUrl: string,
	currentOtaVersion: string | null,
	currentAppVersion: string,
): Promise<boolean> {
	const result = await checkOTAVersion(versionCheckUrl, currentOtaVersion, currentAppVersion)
	return result.hasUpdate && result.isCompatible
}
