/**
 * The first Jellyfin major version that versions its releases as `X.Y`.
 */
const MAJOR_MINOR_VERSIONING_SINCE = 12

/**
 * Formats a Jellyfin server version for display.
 *
 * Starting with Jellyfin 12, releases are versioned as `X.Y` (e.g. `12.4`),
 * but the server still reports a three part version (e.g. `12.4.0`), so the
 * patch component is dropped. Earlier versions (e.g. `10.11.5`) and versions
 * that don't parse are returned unchanged.
 *
 * @param version - The version reported by the server.
 * @returns The version to display.
 */
export function formatServerVersion(version: string): string {
	const match = /^(\d+)\.(\d+)(?:\.\d+)*$/.exec(version.trim())

	if (!match) return version

	const [, major, minor] = match

	return Number(major) >= MAJOR_MINOR_VERSIONING_SINCE ? `${major}.${minor}` : version
}
