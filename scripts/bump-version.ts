import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import {
	GRADLE_PROPERTIES_PATH,
	PBXPROJ_PATH,
	readAndroidVersionCode,
	readIOSBuildNumber,
} from './generate-config'

/**
 * Replaces `react-native bump-version` (react-native-cli-bump-version) from upstream: bumps the
 * package.json version, sets it as the iOS MARKETING_VERSION, and increments the iOS
 * CURRENT_PROJECT_VERSION and the Android versionCode by one.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packagePath = path.join(root, 'package.json')

export type BumpType = 'major' | 'minor' | 'patch'

export function bumpSemver(version: string, type: BumpType) {
	const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version)
	if (!match) throw new Error(`Not a major.minor.patch version: ${version}`)
	const [major, minor, patch] = match.slice(1).map(Number)
	if (type === 'major') return `${major + 1}.0.0`
	if (type === 'minor') return `${major}.${minor + 1}.0`
	return `${major}.${minor}.${patch + 1}`
}

export function applyIOSVersion(pbxproj: string, version: string, build: number) {
	return pbxproj
		.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
		.replace(/CURRENT_PROJECT_VERSION = \d+;/g, `CURRENT_PROJECT_VERSION = ${build};`)
}

export function applyAndroidVersionCode(properties: string, code: number) {
	return properties.replace(/^versionCode=\d+$/m, `versionCode=${code}`)
}

export function bumpVersion(options: { type?: BumpType; semver?: string }) {
	const manifest = fs.readFileSync(packagePath, 'utf8')
	const { version } = JSON.parse(manifest) as { version: string }
	const next = options.semver ?? bumpSemver(version, options.type!)
	const ios = readIOSBuildNumber() + 1
	const android = readAndroidVersionCode() + 1

	fs.writeFileSync(
		packagePath,
		manifest.replace(/("version":\s*)"[^"]+"/, `$1${JSON.stringify(next)}`),
	)
	fs.writeFileSync(
		PBXPROJ_PATH,
		applyIOSVersion(fs.readFileSync(PBXPROJ_PATH, 'utf8'), next, ios),
	)
	fs.writeFileSync(
		GRADLE_PROPERTIES_PATH,
		applyAndroidVersionCode(fs.readFileSync(GRADLE_PROPERTIES_PATH, 'utf8'), android),
	)
	return { from: version, version: next, buildNumbers: { android, ios } }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { values } = parseArgs({
		options: { type: { type: 'string' }, semver: { type: 'string' } },
	})
	const type = values.type as BumpType | undefined
	if (values.semver === undefined && !['major', 'minor', 'patch'].includes(type ?? '')) {
		console.error(
			'Usage: bun scripts/bump-version.ts --type major|minor|patch [--semver x.y.z]',
		)
		process.exit(2)
	}
	const result = bumpVersion({ type, semver: values.semver })
	console.log(
		`${result.from} -> ${result.version} (android ${result.buildNumbers.android}, ios ${result.buildNumbers.ios})`,
	)
}
